import { expect, spyOn, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import type { Room } from "../../../core/protocol";
import { App } from "./app";
import * as hooks from "./hooks/useCouncil";

test("the project picker sits above the first message and moves to the header after sending", () => {
  const project = "/work/Backlog.md";
  const room: Room = { id: "room", name: "", project, slots: [], sharing: "immediate", turns: [] };
  const council = spyOn(hooks, "useCouncil").mockReturnValue({
    workspace: { type: "workspace", room, rooms: [], projects: [project], cwd: project },
    connected: true,
    error: "",
    setError: () => {},
    send: () => {},
    terminal: { current: null },
  });
  try {
    const render = () => {
      const html = renderToStaticMarkup(<App />);
      expect(html.match(/class="chat-project"/g)).toHaveLength(1);
      return html;
    };
    for (const folder of [project, null]) {
      room.project = folder;
      const html = render();
      expect(html).toContain(`aria-label="Change project for this chat · ${folder ? "Backlog.md" : "No folder"}"`);
      expect(html).toMatch(/class="intro".*class="chat-project".*id="message"/s);
    }

    room.slots.push({ agent: "codex", member: true, run: "run", ready: true });
    expect(render()).toMatch(/class="intro".*class="chat-project"/s);
    room.turns.push({ id: "first", time: 1, text: "Hello", replies: [] });
    expect(render()).toMatch(/<header>.*class="chat-project".*<\/header>/s);
  } finally {
    council.mockRestore();
  }
});
