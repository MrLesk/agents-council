import { accessSync, constants, mkdirSync, realpathSync, statSync } from "node:fs";
import { readdir } from "node:fs/promises";
import { homedir } from "node:os";
import { dirname, isAbsolute, join } from "node:path";
import { folder, type FolderListing, type Project } from "./protocol";

export function localFolder(input: string) {
  const path = input === "~" ? homedir() : input.startsWith("~/") ? join(homedir(), input.slice(2)) : input;
  if (!isAbsolute(path)) throw new Error("Enter a full folder path or start with ~/.");
  try {
    const resolved = realpathSync(path);
    if (!statSync(resolved).isDirectory()) throw new Error();
    accessSync(resolved, constants.R_OK | constants.X_OK);
    return resolved;
  } catch {
    throw new Error("Can’t open this folder. Check the path and your access.");
  }
}

export function workingDirectory(path: string, scratch: boolean) {
  if (scratch) mkdirSync(path, { recursive: true, mode: 0o700 });
  const resolved = localFolder(path);
  if (resolved !== path) throw new Error("The project folder changed. Choose the folder again.");
  return resolved;
}

// Pass the directory as an argument so folder names are never executable code.
const macPicker = `
ObjC.import("AppKit")
function run(argv) {
  const app = $.NSApplication.sharedApplication
  app.setActivationPolicy($.NSApplicationActivationPolicyAccessory)
  const panel = $.NSOpenPanel.openPanel
  panel.canChooseDirectories = true
  panel.canChooseFiles = false
  panel.canCreateDirectories = true
  panel.allowsMultipleSelection = false
  panel.directoryURL = $.NSURL.fileURLWithPath(argv[0])
  panel.prompt = "Open"
  app.activateIgnoringOtherApps(true)
  return JSON.stringify(panel.runModal === $.NSModalResponseOK ? panel.URL.path.js : null)
}`;

// null means the user cancelled. Only unavailability should open the browser picker.
export type FolderPicker = (start: string, signal: AbortSignal) => Promise<string | null | undefined>;

const pickFolder: FolderPicker = async (start, signal) => {
  if (process.platform !== "darwin" || process.env.SSH_CONNECTION) return;
  const picker = Bun.spawn(["/usr/bin/osascript", "-l", "JavaScript", "-e", macPicker, start], {
    stdin: "ignore",
    stdout: "pipe",
    stderr: "ignore",
    signal,
  });
  const output = await new Response(picker.stdout).text();
  if ((await picker.exited) === 0) return JSON.parse(output);
};

export async function chooseFolder(project: Project, signal: AbortSignal, pick = pickFolder) {
  let start = homedir();
  if (project) {
    try {
      start = localFolder(dirname(project));
    } catch {
      // The project's disk may be disconnected.
    }
  }
  try {
    const path = await pick(start, signal);
    if (signal.aborted || path === null) return Response.json({ path: null });
    if (path !== undefined) return Response.json({ path: localFolder(folder.parse(path)) });
  } catch {
    // If the local desktop can't show the chooser, keep browsing in Council.
  }
  return Response.json({ fallback: start });
}

export async function listFolders(request: Request) {
  try {
    const path = localFolder(folder.parse(await request.json()));
    const entries = await readdir(path, { withFileTypes: true });
    const folders = entries
      .filter((entry) => entry.isDirectory() && !entry.name.startsWith("."))
      .map((entry) => join(path, entry.name))
      .sort(new Intl.Collator(undefined, { numeric: true }).compare);
    return Response.json({
      path,
      parent: dirname(path) === path ? null : dirname(path),
      folders,
    } satisfies FolderListing);
  } catch {
    return new Response("Can’t open this folder. Check the path and your access.", { status: 400 });
  }
}
