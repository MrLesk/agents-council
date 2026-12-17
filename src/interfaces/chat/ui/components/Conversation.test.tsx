import "../../../../agents/registry";
import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import type { Room, Slot } from "../../../../core/protocol";
import { appendQuote, Composer, type Draft } from "./Composer";
import { Conversation } from "./Conversation";
import { TerminalView } from "./TerminalView";

function unused(): never {
  throw Error("Unexpected action during render");
}

test("the full terminal names the session being ended and inline requests can only be closed", () => {
  const props = {
    room: "room",
    slot: { agent: "claude", ready: true } as const,
    run: "run",
    terminal: { current: null },
    send: unused,
    back: unused,
    quote: unused,
  };
  const full = renderToStaticMarkup(<TerminalView {...props} />);
  expect(full).toContain('aria-label="End session for Claude Code"');
  expect(full).toContain("End session</button>");
  const review = renderToStaticMarkup(<TerminalView {...props} review="Sign in" />);
  expect(review).toContain('aria-label="Close review"');
  expect(review).not.toContain("End session");
});

function composer(slots: Slot[], draft: Draft = { text: "", excluded: [] }) {
  return renderToStaticMarkup(
    <Composer
      room={{ id: "room", name: "Chat", project: null, sharing: "immediate", slots, turns: [] }}
      draft={draft}
      edit={unused}
      send={unused}
      summon={unused}
      attach={unused}
      onSubmit={unused}
    />,
  );
}

test("the composer stays quiet in new, reopened and active chats", () => {
  const saved: Slot = { agent: "codex", member: true, ready: false };
  const active = { ...saved, run: "run", ready: true };
  for (const slots of [[], [saved], [active]]) {
    for (const text of ["", "Hello"]) {
      expect(composer(slots, { text, excluded: [] })).toContain('class="hint" aria-live="polite"></div>');
    }
  }
});

test("directed messages and group attachments explain who can see them", () => {
  const slots: Slot[] = [
    { agent: "codex", member: true, ready: false },
    { agent: "claude", member: true, ready: false },
  ];
  const draft: Draft = { text: "Thoughts?", excluded: ["claude"] };
  expect(composer(slots, draft)).toContain("Everyone in this chat can see your message.");
  expect(composer(slots, { ...draft, excluded: [] })).not.toContain("Everyone in this chat");
  const files = [new File(["hi"], "notes.txt")];
  expect(composer(slots, { ...draft, files })).toContain("Everyone in this chat can see these files.");
  expect(composer(slots.slice(0, 1), { ...draft, files })).not.toContain("Everyone in this chat");
});

test("folder access still explains the choice and identifies the agent and folder", () => {
  const html = composer([{ agent: "agy", member: true, ready: false, run: "run", trustPath: "/work/demo" }]);
  expect(html).toContain("/work/demo");
  expect(html).toContain("read, edit and run files");
  expect(html).toContain("Refuse stops the agent");
  expect(html).toContain('aria-label="Accept folder access for Antigravity"');
  expect(html).toContain('aria-label="Refuse folder access for Antigravity"');
});

test("a passage keeps the draft, files and selected line breaks and asks the other agents", () => {
  const slots: Slot[] = [
    { agent: "codex", member: true, ready: true },
    { agent: "claude", member: true, ready: false },
  ];
  const draft: Draft = { text: "Thoughts?", excluded: [], files: [new File(["hi"], "notes.txt")] };
  const result = appendQuote(draft, slots, "codex", "One line\n  indented code");
  expect(result.text).toBe("Thoughts?\n\nCodex wrote\n> One line\n>   indented code\n\n");
  expect(result.files).toBe(draft.files);
  expect(result.excluded).toEqual(["codex"]);
  expect(draft.text).toBe("Thoughts?");
});

test("quoting keeps an existing reply target and never excludes the only agent", () => {
  const slots: Slot[] = [
    { agent: "codex", member: true, ready: true },
    { agent: "agy", member: false, ready: false },
  ];
  expect(appendQuote({ text: "", excluded: [] }, slots, "codex", "words").excluded).toEqual([]);
  const reply: Draft = { text: "", excluded: ["agy"], replyTo: { ref: "first", previous: [] } };
  const result = appendQuote(reply, [...slots, { agent: "claude", member: true, ready: true }], "codex", "words");
  expect(result.replyTo).toEqual(reply.replyTo);
  expect(result.excluded).toEqual(reply.excluded);
});

test("a collapsed answer keeps its preview and actions without folding other posts from the same agent", () => {
  const post = { agent: "codex", status: "complete", acknowledged: true } as const;
  const room: Room = {
    id: "room",
    project: null,
    name: "Planning",
    sharing: "immediate",
    slots: [{ agent: "codex", member: true, ready: true }],
    turns: [
      {
        id: "turn",
        time: 0,
        text: "What should we build?",
        files: [{ name: "Plan for Friday.md", size: 1024, path: "/private/1.md" }],
        replies: [
          {
            ...post,
            ref: "first",
            text: "**One room** with a single door.",
            receipts: { claude: "read", agy: "sent" },
          },
        ],
        followUps: [{ ...post, ref: "second", text: "Another option." }],
      },
    ],
  };
  const render = (collapsed?: ReadonlySet<string>) =>
    renderToStaticMarkup(
      <Conversation
        room={room}
        send={unused}
        open={unused}
        summon={unused}
        setup={unused}
        back={unused}
        terminal={{ current: null }}
        draft={{ text: "", excluded: [], files: [new File(["hi"], "notes.txt")] }}
        edit={unused}
        quote={unused}
        collapsed={collapsed}
        onCollapse={unused}
      />,
    );
  expect(render()).not.toContain("fold-preview");
  const html = render(new Set(["first"]));
  for (const view of [render(), html]) {
    expect(view).toContain('aria-label="Read by Claude Code"');
    expect(view).toContain('aria-label="Codex · Read"');
    expect(view).toContain('aria-label="Sent to Antigravity"');
    expect(view).not.toContain('aria-label="Read by Codex"');
    expect(view.match(/class="message reply" data-agent="codex"/g)).toHaveLength(2);
    expect(view.match(/class="receipts"/g)).toHaveLength(2);
    expect(view.match(/aria-label="Reply to Codex"/g)).toHaveLength(2);
    expect(view).not.toContain('aria-label="Quote');
    expect(view).not.toContain("quote-selection");
  }
  expect(html).toContain("Plan for Friday.md");
  expect(html).not.toContain("/private/");
  expect(html).toContain('aria-label="Remove notes.txt"');
  expect(html).not.toContain('aria-label="Remove Plan for Friday.md"');
  expect(html).toContain('aria-label="Attach files"');
  expect(html).toContain('aria-controls="answer-first" aria-expanded="false"');
  expect(html).toContain('id="answer-first" hidden=""');
  expect(html).toContain('class="fold-preview"><span>One room with a single door.</span>');
  expect(html).toContain('id="answer-second"><div class="prose answer">');
});
