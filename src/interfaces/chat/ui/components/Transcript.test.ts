import "../../../../agents/registry";
import { expect, test } from "bun:test";
import type { Room } from "../../../../core/protocol";
import { textExport } from "./Transcript";

const answer = [
  "Use **café** with [details](https://example.com).",
  "",
  "3. First item",
  "4. Next item",
  "",
  "| City | Stop |",
  "| --- | --- |",
  "| 東京 | A |",
  "",
  "```js",
  "  const literal = '**hi**';",
  "```",
].join("\n");

const chat: Room = {
  id: "room-id",
  name: "Puzzle / test: 東京?",
  project: "/private/project",
  transcriptPath: "/private/chat.json",
  sharing: "immediate",
  slots: [{ agent: "agy", ready: true, run: "process-id", error: "terminal failure" }],
  turns: [
    {
      id: "first",
      time: Date.UTC(2026, 11, 12, 12),
      text: "Can you keep **this**?",
      files: [{ name: "notes.md", size: 1024, path: "/private/1.md" }],
      to: ["claude", "codex"],
      replies: [
        { ref: "original", agent: "codex", acknowledged: true, status: "complete", text: answer },
        { ref: "silent", agent: "agy", acknowledged: true, status: "complete", text: " " },
      ],
      followUps: [
        {
          ref: "reaction",
          replyTo: "original",
          agent: "claude",
          acknowledged: true,
          status: "complete",
          text: "One more thing.",
        },
      ],
    },
    {
      id: "next",
      time: Date.UTC(2026, 11, 12, 12, 5),
      replyTo: "reaction",
      text: "Tell me more.",
      replies: [
        { ref: "pending", agent: "agy", acknowledged: true, status: "waiting", text: "unfinished" },
        { ref: "stopped", agent: "claude", acknowledged: true, status: "interrupted", text: "partial" },
      ],
    },
  ],
};

test("exports follow chat order, name participants and link replies without private or pending data", () => {
  for (const format of ["md", "txt"] as const) {
    const { name, content } = textExport(chat, format);
    expect(name).toBe(`Council - Puzzle test 東京.${format}`);
    expect(content).toContain("1. You to Claude Code and Codex");
    expect(content).toContain("Can you keep **this**?");
    expect(content).toContain("Attached file: notes.md (1024 bytes)");
    expect(content).toContain("2. Codex");
    expect(content).toContain("3. Claude Code · Reply to #2 (Codex)");
    expect(content).toMatch(/4\. You · .*Reply to #3 \(Claude Code\)/);
    expect(content.trimEnd()).toEndWith("Tell me more.");
    expect(content).not.toMatch(
      /Antigravity|private|terminal failure|room-id|process-id|unfinished|partial|acknowledged/,
    );
  }
});

test("exports interleave late answers, peer replies and human messages in completion order", () => {
  const complete = { status: "complete", acknowledged: true } as const;
  const room: Room = {
    ...chat,
    turns: [
      {
        id: "one",
        text: "First question",
        time: 10,
        replies: [
          { ...complete, agent: "claude", ref: "slow", text: "Last answer", finishedAt: 50 },
          { ...complete, agent: "codex", ref: "fast", text: "First answer", finishedAt: 20 },
          { ...complete, agent: "agy", ref: "silent", text: "", finishedAt: 21 },
        ],
        followUps: [{ ...complete, agent: "agy", ref: "peer", text: "Peer answer", replyTo: "fast", finishedAt: 30 }],
      },
      {
        id: "two",
        text: "Another question",
        time: 40,
        replyTo: "peer",
        replies: [{ agent: "codex", ref: "live", status: "waiting", acknowledged: true, text: "Still typing" }],
      },
    ],
  };
  for (const format of ["md", "txt"] as const) {
    const { content } = textExport(room, format);
    expect(content).toContain("2. Codex");
    expect(content).toContain("3. Antigravity · Reply to #2 (Codex)");
    expect(content).toMatch(/4\. You · .*Reply to #3 \(Antigravity\)/);
    expect(content).toContain("5. Claude Code");
    expect(content.trimEnd()).toEndWith("Last answer");
    expect(content).not.toContain("Still typing");
  }
});

test("Markdown keeps formatting and TXT keeps readable links, tables and literal code", () => {
  const md = textExport(chat, "md").content;
  expect(md).toStartWith("# Puzzle / test: 東京?");
  expect(md).toContain(`## 2. Codex\n\n${answer}`);
  const txt = textExport(chat, "txt").content;
  expect(txt).toContain("Use café with details (https://example.com).");
  expect(txt).toContain("3. First item\n4. Next item");
  expect(txt).toContain("City\tStop\n東京\tA");
  expect(txt).toContain("  const literal = '**hi**';");
  expect(txt).not.toContain("```");
  expect(textExport({ ...chat, name: "../.." }, "txt").name).toBe("Council chat.txt");
});
