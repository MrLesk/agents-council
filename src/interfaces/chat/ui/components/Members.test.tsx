import { agentIds } from "../../../../agents/registry";
import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import type { Agent, Reply, Room, Slot, Turn } from "../../../../core/protocol";
import { ReplyActivity } from "./Members";

function reply(agent: Agent, status: Reply["status"] = "waiting"): Reply {
  return { agent, status, ref: agent, acknowledged: false };
}

function render(turns: Partial<Turn>[], overrides: Partial<Slot> = {}) {
  const room: Room = {
    id: "room",
    name: "Chat",
    sharing: "immediate",
    project: null,
    slots: agentIds().map((agent) => ({ agent, member: true, run: agent, ready: false, ...overrides })),
    turns: turns.map((turn, i) => ({ id: String(i), time: i, text: "Question", replies: [], ...turn })),
  };
  return renderToStaticMarkup(<ReplyActivity room={room} />);
}

test("only current responders appear, grouped by live progress across turns", () => {
  const claude = reply("claude");
  const codex = reply("codex");
  const agy = reply("agy");
  const turns = [{ replies: [claude, codex, agy] }, { replies: [reply("codex", "queued")] }];
  const start = render(turns, { attention: "busy" });
  expect(start).toContain("Claude Code, Codex, and Antigravity are thinking");
  expect(start.match(/class="profile /g)).toHaveLength(3);
  expect(start).toContain("typing-dots");
  agy.acknowledged = true;
  expect(render(turns)).toBe(start);
  agy.text = "First words";
  expect(render(turns)).toContain("Claude Code and Codex are thinking · Antigravity is replying");
  claude.status = "complete";
  codex.status = "interrupted";
  expect(render(turns)).toContain("Antigravity is replying");
  expect(render(turns)).not.toContain("Codex");
  agy.status = "complete";
  expect(render(turns)).toEqual(render([]));
});

test("observers, silent peer reviews and blocked deliveries never look like writers", () => {
  const idle = render([]);
  expect(idle).not.toContain("typing-dots");
  const directed: Partial<Turn> = {
    to: ["codex"],
    replies: [reply("claude"), reply("codex"), reply("agy", "cancelled")],
  };
  expect(render([directed])).toContain("Codex is thinking");
  expect(render([directed])).not.toContain("Claude Code");
  for (const slot of [
    { starting: true },
    { ready: true },
    { run: undefined },
    { member: false },
    { error: "Exited" },
  ]) {
    expect(render([directed], slot)).toBe(idle);
  }
  for (const attention of ["login", "approval", "folder", "hooks", "setup", "choice"] as const) {
    expect(render([directed], { attention })).toBe(idle);
  }
  const followUp = reply("claude");
  directed.replies = [{ ...reply("codex"), needsEnter: true }];
  directed.followUps = [followUp];
  expect(render([directed])).toBe(idle);
  followUp.text = "One correction";
  followUp.replyTo = "codex";
  expect(render([directed])).toContain("Claude Code is replying");
});
