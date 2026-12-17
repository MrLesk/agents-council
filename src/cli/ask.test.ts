import { afterEach, expect, test } from "bun:test";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { History } from "../core/history";
import type { Agent } from "../core/protocol";
import type { Result } from "./ask";

const cli = join(import.meta.dir, "index.ts");
const roots: string[] = [];
afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

// Use a private PATH so a test can never reach an installed agent.
function fixture(modes: Partial<Record<Agent, string>> = {}) {
  const cwd = realpathSync(mkdtempSync(join(tmpdir(), "council-ask-")));
  roots.push(cwd);
  const bin = join(cwd, "bin");
  mkdirSync(bin);
  for (const [agent, mode] of Object.entries(modes)) {
    const script = `#!/bin/sh
echo "$$ ${agent}" >> "$HOME/agents"
exec "$FIXTURE_BUN" "$FIXTURE_AGENT" ${agent} ${mode} "$@"
`;
    writeFileSync(join(bin, agent), script, { mode: 0o700 });
  }
  const env = {
    HOME: cwd,
    USERPROFILE: cwd,
    PATH: bin,
    FIXTURE_BUN: process.execPath,
    FIXTURE_AGENT: join(import.meta.dir, "../test/agent.ts"),
  };
  function run(args: string[], input: string | null = "") {
    const proc = Bun.spawn([process.execPath, cli, ...args], {
      cwd,
      env,
      stdin: "pipe",
      stdout: "pipe",
      stderr: "pipe",
    });
    if (input) proc.stdin.write(input);
    if (input !== null) proc.stdin.end();
    return proc;
  }
  async function ask(...args: string[]) {
    const proc = run(["ask", "--json", ...args]);
    const [exit, out, err] = await Promise.all([
      proc.exited,
      new Response(proc.stdout).text(),
      new Response(proc.stderr).text(),
    ]);
    expect(err).toBe("");
    const result: Result = JSON.parse(out);
    expect(exit).toBe(result.ok ? 0 : 1);
    return result;
  }
  function launches() {
    if (!existsSync(join(cwd, "agents"))) return [];
    return readFileSync(join(cwd, "agents"), "utf8")
      .trim()
      .split("\n")
      .map((row) => {
        const [pid, agent] = row.split(" ");
        return { pid: Number(pid), agent };
      });
  }
  async function manage(...args: string[]) {
    const proc = run(["agent", ...args]);
    const [exit, out, err] = await Promise.all([
      proc.exited,
      new Response(proc.stdout).text(),
      new Response(proc.stderr).text(),
    ]);
    return { exit, out, err };
  }
  return { cwd, run, ask, launches, manage };
}

test("ask rejects empty or invalid questions and checks all executables before starting the group", async () => {
  const { ask, launches } = fixture({ claude: "discussion" });
  for (const args of [
    ["hello"],
    ["--to", "claude", "  "],
    ["--to", "claude", "x".repeat(8001)],
    ["--to", "claude", "--timeout", "0", "test"],
    ["--to", "agy,antigravity", "test"],
    ["--to", "other", "test"],
    ["--to", "claude,agy", "test"],
  ]) {
    const result = await ask(...args);
    expect(result.ok).toBe(false);
    expect(result.error).toBeTruthy();
  }
  expect(launches()).toEqual([]);
});

// These integration tests install small executable shell scripts as the agent commands.
const shellTest = test.skipIf(process.platform === "win32");
shellTest("ask starts all three commands without arguments and reports an interrupted model choice", async () => {
  const { cwd, ask, launches } = fixture({ claude: "normal", agy: "normal", codex: "model-blocked" });
  const store = new History(cwd, join(cwd, ".agents-council", "chats"));
  store.remember(null, {
    claude: { model: "sonnet", effort: "high" },
    agy: { model: "gemini-4-hydrogen", effort: "xhigh" },
    codex: { model: "gpt-6.2-sol", effort: "medium" },
  });
  const result = await ask("--to", "claude,agy,codex", "--independent", "Hello");
  expect(launches()).toHaveLength(3);
  expect(result.ok).toBe(false);
  expect(
    result.replies
      .filter((r) => r.acknowledged)
      .map((r) => r.agent)
      .sort(),
  ).toEqual(["agy", "claude"]);
  expect(result.replies.find((r) => r.agent === "codex")?.error).toContain("/model");
});

shellTest("ask returns only the named agents and one round of linked peer replies, then closes both", async () => {
  const { cwd, ask, launches } = fixture({ claude: "discussion", agy: "discussion", codex: "normal" });
  const { ok, replies } = await ask("--to", "claude,antigravity", "Discuss this");
  expect(ok).toBe(true);
  expect(replies.map((p) => p.text).sort()).toEqual([
    "Comment from agy ✓",
    "Comment from claude ✓",
    "Reply from agy ✓",
    "Reply from claude ✓",
  ]);
  expect(replies.every((p) => p.acknowledged)).toBe(true);
  for (const comment of replies.filter((p) => p.replyTo)) {
    expect(replies.find((p) => p.ref === comment.replyTo)?.agent).toBe(comment.agent === "agy" ? "claude" : "agy");
  }
  expect(
    launches()
      .map(({ agent }) => agent)
      .sort(),
  ).toEqual(["agy", "claude"]);
  for (const { pid } of launches()) expect(() => process.kill(pid, 0)).toThrow();
  expect(existsSync(join(cwd, ".agents-council"))).toBe(false);
});

shellTest("piped questions produce clean text and can skip the peer round", async () => {
  const { run } = fixture({ claude: "discussion", agy: "discussion" });
  const proc = run(["ask", "--to", "claude,agy", "--independent"], "Test this\nover two lines\n");
  expect(await proc.exited).toBe(0);
  expect((await new Response(proc.stdout).text()).trim().split("\n\n").sort()).toEqual([
    "Antigravity\nReply from agy ✓",
    "Claude Code\nReply from claude ✓",
  ]);
  expect(await new Response(proc.stderr).text()).toBe("");
});

shellTest(
  "a silent answer completes successfully, while permissions and timeouts preserve other answers",
  async () => {
    const { ask } = fixture({ claude: "normal", agy: "folder", codex: "stall" });
    const silence = await ask("--to", "claude", "stay silent");
    expect(silence.ok).toBe(true);
    expect(silence.replies[0]?.text).toBe("");
    const permission = await ask("--to", "claude,agy", "hello", "--timeout", "2");
    expect(permission.ok).toBe(false);
    expect(permission.replies[0]?.text).toBe("Reply from claude ✓");
    expect(permission.replies[1]?.error).toContain("review access");
    expect(permission.replies[1]?.acknowledged).toBe(false);
    const stalled = await ask("--to", "codex,claude", "hello", "--timeout", "2");
    expect(stalled.ok).toBe(false);
    expect(stalled.replies[0]?.text).toBe("Reply from claude ✓");
    expect(stalled.replies[1]?.error).toContain("within 2 seconds");
    expect(stalled.replies[1]?.acknowledged).toBe(true);
  },
  10000,
);

shellTest(
  "talk keeps the same terminals, directs one turn and saves a browser-readable transcript only on request",
  async () => {
    const { cwd, run, launches } = fixture({ claude: "normal", agy: "normal" });
    const root = join(cwd, ".agents-council", "chats");
    const store = new History(cwd, root);
    store.remember(null, { claude: { model: "opus", effort: "high" } });
    const index = readFileSync(join(root, "projects.json"), "utf8");
    const proc = run(["talk", "--to", "claude,antigravity", "--independent", "--json", "--save"], null);
    const reader = proc.stdout.pipeThrough(new TextDecoderStream()).getReader();
    async function send(line: string) {
      proc.stdin.write(`${line}\n`);
      await proc.stdin.flush();
      let response = "";
      while (!response.includes("\n")) {
        const { done, value } = await reader.read();
        if (done) throw new Error("Council closed early.");
        response += value;
      }
      const result: Result = JSON.parse(response);
      expect(result.ok).toBe(true);
      return result.replies;
    }
    try {
      const first = await send("/to claude First question");
      expect(first.find((r) => r.agent === "agy")).toMatchObject({ acknowledged: true, text: "" });
      expect(first.find((r) => r.agent === "claude")?.text).toBe("Reply from claude ✓");
      const original = launches();
      expect(original).toHaveLength(2);
      for (const { pid } of original) expect(process.kill(pid, 0)).toBe(true);
      const next = await send("Follow up");
      expect(next.filter((r) => r.text)).toHaveLength(2);
      expect(launches()).toEqual(original);
      expect(store.load()).toHaveLength(0);
      proc.stdin.write("/exit\n");
      await proc.stdin.flush();
      expect(await proc.exited).toBe(0);
      const [chat] = store.load();
      expect(chat?.turns.map((t) => t.text)).toEqual(["First question", "Follow up"]);
      expect(chat?.turns[0]?.to).toEqual(["claude"]);
      expect(chat?.turns[1]?.to).toBeUndefined();
      expect(chat?.turns[0]?.replies.find((r) => r.agent === "claude")?.receipts?.agy).toBe("read");
      expect(chat?.slots.find((s) => s.agent === "claude")?.preferences).toEqual({ model: "opus", effort: "high" });
      expect(readFileSync(join(root, "projects.json"), "utf8")).toBe(index);
      expect(await new Response(proc.stderr).text()).toContain(chat?.transcriptPath ?? "missing chat");
      for (const { pid } of original) expect(() => process.kill(pid, 0)).toThrow();
    } finally {
      if (proc.exitCode === null) proc.kill();
      await proc.exited;
    }
  },
  10000,
);

shellTest(
  "talk closes on EOF and never silently continues after a failed question",
  async () => {
    const { cwd, run, launches } = fixture({ agy: "normal" });
    const proc = run(["talk", "--to", "agy", "--json"], "First\nSecond\n");
    expect(await proc.exited).toBe(0);
    expect((await new Response(proc.stdout).text()).trim().split("\n")).toHaveLength(2);
    expect(launches()).toHaveLength(1);
    expect(existsSync(join(cwd, ".agents-council"))).toBe(false);
    const failed = run(["talk", "--to", "agy", "--json", "--timeout", "1"], "pause here\nAnother question\n");
    expect(await failed.exited).toBe(1);
    expect(JSON.parse(await new Response(failed.stdout).text()).ok).toBe(false);
    expect(launches()).toHaveLength(2);
    for (const { pid } of launches()) expect(() => process.kill(pid, 0)).toThrow();
  },
  10000,
);

shellTest("a failed transcript write leaves the single JSON answer available and exits with an error", async () => {
  const { cwd, run } = fixture({ claude: "normal" });
  writeFileSync(join(cwd, ".agents-council"), "occupied");
  const proc = run(["ask", "--to", "claude", "question", "--json", "--save"]);
  expect(await proc.exited).toBe(1);
  expect(JSON.parse(await new Response(proc.stdout).text()).replies[0].text).toBe("Reply from claude ✓");
  expect(await new Response(proc.stderr).text()).toContain("save the chat");
});

test("local adapters are explicit copies and broken files do not take down other agents", async () => {
  const { cwd, manage, launches } = fixture();
  const file = join(cwd, "example.ts");
  writeFileSync(file, readFileSync(join(import.meta.dir, "../../examples/agent/index.ts")));
  expect((await manage("list")).out).not.toContain("example");
  expect((await manage("add", file)).exit).toBe(0);
  expect((await manage("add", file)).exit).not.toBe(0);
  writeFileSync(file, 'throw Error("Changed source")');
  const list = await manage("list");
  expect(list.out).toContain("example\tExample\texample");
  expect(list.err).toBe("");
  const installed = join(cwd, ".agents-council", "adapters", "example.mjs");
  writeFileSync(installed, 'throw Error("Broken module")');
  const broken = await manage("list");
  expect(broken.exit).toBe(0);
  expect(broken.out).toContain("pi\tPi\tpi");
  expect(broken.out).not.toContain("example");
  expect(broken.err).toContain("Skipping adapter example");
  expect((await manage("remove", "../example")).exit).not.toBe(0);
  expect((await manage("remove", "example")).exit).toBe(0);
  expect(existsSync(installed)).toBeFalse();
  expect((await manage("remove", "pi")).exit).not.toBe(0);
  expect(launches()).toEqual([]);
});

shellTest(
  "a new adapter can join Pi, exchange replies, and leave its chat readable after removal",
  async () => {
    const { cwd, manage, run, ask, launches } = fixture({ pi: "discussion", "sample-tool": "discussion" });
    const file = join(cwd, "sample.js");
    writeFileSync(
      file,
      `export default {
    id:"sample", command:"sample-tool", name:"Sample Bot", icon:"S", color:"#305588",
    models:{local:"Local"},efforts:["fast"],
    configure({model,effort}){
      if(model!=="local"||effort!=="fast") throw new Error("Missing preferences");
      return (view,ready)=>ready && view.cursor.before.trim()==="❯" ? true : undefined
    },
    inspect(view){return view.cursor.before.trim()==="❯" && !view.cursor.after.trim()?"ready":"blocked"},
    formatMessage({text}){return text.replace("quiet example","stay silent")},
    replyLine(line){return line.replace("sample-tool","custom terminal")}
  }`,
    );
    expect((await manage("add", file)).exit).toBe(0);
    const root = join(cwd, ".agents-council", "chats");
    const preferences = { model: "local", effort: "fast" };
    new History(cwd, root).remember(cwd, { sample: preferences });
    const silence = await ask("--to", "sample", "--timeout", "3", "quiet example");
    expect(silence.replies[0]).toMatchObject({ agent: "sample", acknowledged: true, text: "" });
    const proc = run(["ask", "--to", "Sample Bot,pi", "--json", "--save", "--timeout", "4", "Review"]);
    const result: Result = JSON.parse(await new Response(proc.stdout).text());
    expect(await proc.exited).toBe(0);
    expect(result.replies.map((r) => r.text).sort()).toEqual([
      "Comment from custom terminal ✓",
      "Comment from pi ✓",
      "Reply from custom terminal ✓",
      "Reply from pi ✓",
    ]);
    expect(result.replies.every((r) => r.acknowledged)).toBeTrue();
    expect(
      launches()
        .map(({ agent }) => agent)
        .sort(),
    ).toEqual(["pi", "sample-tool", "sample-tool"]);
    expect((await manage("remove", "sample")).exit).toBe(0);
    expect((await ask("--to", "sample", "hello")).ok).toBeFalse();
    const store = new History(cwd, root);
    const chat = store.load()[0];
    if (!chat?.transcriptPath) throw new Error("Missing transcript");
    expect(chat.slots.some((slot) => slot.agent === "sample")).toBeFalse();
    expect(chat.turns[0]?.replies.find((r) => r.agent === "sample")?.text).toBe("Reply from custom terminal ✓");
    expect(chat.turns[0]?.replies.find((r) => r.agent === "pi")?.receipts).toEqual({ sample: "read" });
    store.save(chat);
    const saved = JSON.parse(readFileSync(chat.transcriptPath, "utf8"));
    expect(saved.members).toContain("sample");
    expect(saved.settings.sample).toEqual(preferences);
  },
  10000,
);

shellTest("an invalid adapter callback stops only its own terminal", async () => {
  const { cwd, manage, ask } = fixture({ faulty: "normal", pi: "normal" });
  const file = join(cwd, "faulty.js");
  writeFileSync(file, 'export default {id:"faulty",name:"Faulty",color:"#ffaa00",inspect(){return "invalid"}}');
  expect((await manage("add", file)).exit).toBe(0);
  const result = await ask("--to", "pi,faulty", "--independent", "--timeout", "3", "Review");
  expect(result.ok).toBeFalse();
  expect(result.replies.find((r) => r.agent === "faulty")?.error).toBeTruthy();
  expect(result.replies.find((r) => r.agent === "pi")?.text).toBe("Reply from pi ✓");
});
