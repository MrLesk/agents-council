// A deterministic, offline interactive CLI for PTY and browser tests.
import { readFileSync } from "node:fs";
import { modelMenu } from "./model-menu";

const agent = process.argv[2];
if (!process.stdin.isTTY || !process.stdout.isTTY) process.exit(2);

process.stdin.setRawMode(true);
function print(data: string) {
  process.stdout.write(data);
}
let showingHint = false;
function idle() {
  if (agent === "pi") {
    const border = "─".repeat(process.stdout.columns);
    print(`\r\n${border}\r\n\r\n${border}\r\n/project\r\n0.0%/200k (auto)     model\x1b[3A\r`);
  } else if (agent === "codex") print("\r\n› \x1b[2mTry a task\x1b[0m\x1b[10D");
  else if (agent === "claude" && mode === "suggestion") {
    showingHint = true;
    const border = "─".repeat(process.stdout.columns);
    const example = 'Try "edit index.ts to…"';
    const hint = process.env.NO_COLOR ? example : `\x1b[2m${example}\x1b[0m`;
    print(`\r\n${border}\r\n❯\u00a0${hint}\r\n${border}\x1b[1A\r\x1b[2C`);
  } else if (agent === "agy" && mode === "suggestion") {
    showingHint = true;
    const border = "─".repeat(process.stdout.columns);
    const example = "Auto mode: edits & safe commands auto-approved (shift+tab to cycle)";
    const hint = process.env.NO_COLOR ? example : `\x1b[90m${example}\x1b[0m`;
    print(`\r\n${border}\r\n> ${hint}\r\n${border}\x1b[1A\r\x1b[2C`);
  } else print(agent === "agy" ? "\r\n│ > " : "\r\n❯ ");
}
print(`\x1b[?2004h${agent} ready · ${process.pid} · ${process.cwd()}`);
const mode = process.argv[3];
if (!agent || process.argv.length > 4) process.exit(8);
const picker = modelMenu(agent, mode, print, idle);
const hookMenu = [
  "Hooks need review",
  "4 hooks are new or changed.",
  "Hooks can run outside the sandbox after you trust them.",
  "",
  "› 1. Review hooks",
  "  2. Trust all and continue",
  "  3. Continue without trusting (hooks won't run)",
  "",
  "  enter confirm · esc skip",
].join("\r\n");
let hookEscapes = 0;
let choice = 0;
function showFolder() {
  const yes = agent === "codex" ? "1. Trust and continue" : "Yes, I trust this folder";
  const no = agent === "codex" ? "2. Quit" : "No, exit";
  const options = agent === "claude" ? [no, yes] : [yes, no];
  const cursor = agent === "codex" ? "›" : agent === "claude" ? "❯" : ">";
  print(
    "\x1b[2J\x1b[H" +
      [
        agent === "codex" ? "Folder access" : "Accessing workspace:",
        process.cwd(),
        ...options.map((option, i) => `${i === choice ? cursor : " "} ${option}`),
        agent === "codex" ? "enter continue · esc quit" : "enter to confirm · esc to cancel",
      ].join("\r\n"),
  );
}
const review = mode === "hooks" || mode === "repeat-hooks";
let setup = mode === "setup" || mode === "trust" || review;
if (mode === "folder" || mode === "changed-folder") {
  setup = true;
  showFolder();
} else if (review) {
  print(`\x1b[2J\x1b[H${hookMenu}`);
} else if (mode === "loading") {
  setup = true;
  print(
    "\r\n>_ OpenAI Codex (v0.177.3)\r\n› \x1b[2mAsk Codex to do anything\x1b[0m\r\n  ? for shortcuts\x1b[A\r\x1b[2C",
  );
  setTimeout(() => print("\x1b[2J\x1b[HContinue without trusting (hooks won't run)\r\nenter confirm · esc skip"), 300);
} else if (mode === "trust" && agent === "codex") {
  print("\r\n2. Trust all and continue\r\n3. Continue without trusting (hooks won't run)\r\nenter confirm · esc skip");
} else if (mode === "trust") {
  print(
    "\r\nDo you trust the contents of this project?\r\n> Yes, I trust this folder\r\n  No\r\n↑/↓ Navigate · enter Confirm",
  );
} else if (setup) print("\r\nSelect login method\r\n❯ ");
else idle();

// Real CLI input boxes redraw at the new width rather than leaving a
// full-width border wrapped across the cursor after a terminal resize.
process.on("SIGWINCH", () => {
  if (showingHint) idle();
});

let buffer = "";
process.stdin.on("data", (chunk) => {
  showingHint = false;
  let data = chunk.toString();
  if (setup) {
    if (mode === "folder" || mode === "changed-folder") {
      if (data === "\x1b[A" || data === "\x1b[B") {
        choice = data === "\x1b[A" ? 0 : 1;
        if (mode === "changed-folder") print("\x1b[2J\x1b[HAllow this command? [y/n]");
        else showFolder();
        return;
      }
      if (data !== "\r" || mode === "changed-folder") process.exit(9);
      if (choice !== (agent === "claude" ? 1 : 0)) process.exit(0);
      setup = false;
      print("\x1b[2J\x1b[HFolder accepted");
      idle();
      return;
    }
    if (review) {
      if (data !== "\x1b" || agent !== "codex" || ++hookEscapes > 1) process.exit(9);
      if (mode === "repeat-hooks") {
        print(`\x1b[2J\x1b[H${hookMenu}`);
      } else {
        setup = false;
        print("\x1b[2J\x1b[HSkipped with Escape");
        idle();
      }
      return;
    }
    if (data === "\r") {
      setup = false;
      print("\x1b[2J\x1b[H");
      idle();
    }
    return;
  }
  if (!buffer && picker(data)) return;
  buffer += data;
  // A single paste can arrive across several PTY reads. Echo it as one edit.
  if (buffer.startsWith("\x1b[200~") && !buffer.endsWith("\r")) {
    if (!buffer.endsWith("\x1b[201~")) return;
    data = buffer;
  }
  if (data.includes("hidden paste")) return;
  if (agent === "pi" && data.startsWith("\x1b[200~")) {
    print(`[paste #1 +${data.split("\n").length} lines]`);
    return;
  }
  print(`\x1b[K${data.replaceAll("\x1b[200~", "").replaceAll("\x1b[201~", "").replaceAll("\n", "\r\n")}`);
  if (!buffer.endsWith("\r")) return;
  if (agent === "pi") print("\x1b[J");
  const message = buffer;
  buffer = "";
  if (message === "exit\r") process.exit(3);
  if (message === "open review\r") {
    print(`\x1b[2J\x1b[H${hookMenu}`);
    return;
  }
  const id = message.match(/\[msg=(\w+)\]/)?.[1];
  if (!id) {
    print(`\r\nDirect input at ${process.stdout.columns} columns`);
    idle();
    return;
  }
  if (message.includes("ignore this")) {
    idle();
    return;
  }
  print("\r\n\x1b[36m• [ack=");
  setTimeout(() => {
    print(`${id}]\x1b[0m\r\n`);
    if (mode === "trace" && agent === "codex") print("Checking…\r\n• Ran list\r\n  └ private listing\r\n");
    if (mode === "stall" || message.includes("pause here")) return;
    if (mode === "order" && agent === "claude" && !message.includes("Final peer round")) {
      // Start streaming before the other agents, then finish after them.
      print(`[answer=${id}]\r\nReply from claude`);
      setTimeout(() => {
        print(` ✓\r\n[done=${id}]`);
        idle();
      }, 1300);
      return;
    }
    setTimeout(
      () => {
        const peer = message.match(/Peer: \{"ref":"([a-f0-9]+)"/)?.[1];
        const reaction = mode === "discussion" && message.includes("Final peer round") && peer;
        const files = mode === "files" && message.match(/\nAttachments: (.+)\nHuman message:/)?.[1];
        const answer = files
          ? `Read file sizes in bytes: ${JSON.parse(files)
              .map(({ path }: { path: string }) => readFileSync(path).length)
              .join(", ")}`
          : `Reply from ${agent} ✓`;
        const body = message.includes("Human message: stay silent")
          ? ""
          : reaction
            ? `[reply=${peer}]\r\n[answer=${id}]\r\nComment from ${agent} ✓\r\n`
            : `[answer=${id}]\r\n${answer}\r\n`;
        print(`${body}[done=${id}]`);
        idle();
      },
      mode === "order" && agent === "agy" ? 450 : agent === "claude" ? 240 : 100,
    );
  }, 30);
});
