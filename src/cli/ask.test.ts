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
  return { cwd, run, ask, launches };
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
