import { type Dirent, existsSync, mkdirSync, readdirSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { extname, join } from "node:path";
import { agentId } from "./catalog";
import { register } from "./registry";

const directory = join(homedir(), ".agents-council", "adapters");

// Only explicit, self-contained files installed by the user. Do not resolve
// modules against the current project or execute an edited source on startup.
async function load(source: string, expectedId?: string) {
  const module = await import(`data:text/javascript;base64,${Buffer.from(source).toString("base64")}`);
  return register(module.default, expectedId);
}

export async function loadAdapters() {
  if (!existsSync(directory)) return;
  let entries: Dirent[];
  try {
    entries = readdirSync(directory, { withFileTypes: true });
  } catch {
    console.warn("Could not read the local adapters directory. Check its permissions.");
    return;
  }
  for (const entry of entries) {
    if (!entry.isFile() || !entry.name.endsWith(".mjs")) continue;
    const id = entry.name.slice(0, -4);
    if (!agentId.safeParse(id).success) continue;
    try {
      await load(readFileSync(join(directory, entry.name), "utf8"), id);
    } catch (error) {
      console.warn(`Skipping adapter ${id}.`, error instanceof Error ? error.message : "Check the installed file.");
    }
  }
}

export async function addAdapter(path: string) {
  const ext = extname(path);
  if (![".mjs", ".js", ".ts"].includes(ext)) throw new Error("Choose a single .ts, .js or .mjs module.");
  const compiler = new Bun.Transpiler({ loader: ext === ".ts" ? "ts" : "js", target: "bun" });
  const source = compiler.transformSync(readFileSync(path, "utf8"));
  if (compiler.scanImports(source).length)
    throw new Error("Bundle the adapter and its imports into one file before adding it.");
  const adapter = await load(source);
  mkdirSync(directory, { recursive: true, mode: 0o700 });
  writeFileSync(join(directory, `${adapter.id}.mjs`), source, { flag: "wx", mode: 0o600 });
  console.log(`Added ${adapter.name}. Restart the web server to refresh an open workspace.`);
}

export function removeAdapter(value: string) {
  const path = join(directory, `${value}.mjs`);
  if (!agentId.safeParse(value).success || !existsSync(path)) throw new Error("Choose a locally installed agent ID.");
  unlinkSync(path);
  console.log(`Removed ${value}. Restart the web server to refresh an open workspace.`);
}
