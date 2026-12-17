import { expect, test } from "bun:test";
import { Terminal } from "@xterm/headless";
import { promptState, readReply, terminalView } from "../core/markers";
import pi from "./pi";

// The editor and reply rows here mirror Pi's alternate screen, including
// the right padding and the two different indent levels of nested fences.
test("Pi only reports an empty editor, and recognizes a newly collapsed paste", async () => {
  const screen = new Terminal({ allowProposedApi: true, cols: 90, rows: 24 });
  const rule = "─".repeat(90);
  async function draw(text = "", input = "", footer = "0.0%/200k (auto)     model") {
    const frame = [text, rule, input, rule, "/tmp", footer].join("\r\n");
    await new Promise<void>((resolve) =>
      screen.write(
        `\x1b[?1049h\x1b[?2004h\x1b[2J\x1b[H${frame}\x1b[3A\r${input ? `\x1b[${input.length}C` : ""}`,
        resolve,
      ),
    );
    return terminalView(screen);
  }
  try {
    const empty = await draw();
    expect(promptState(screen, pi.id)).toBe("ready");
    await draw("Warning: No models available. Use /login to log into a provider");
    expect(promptState(screen, pi.id)).toBe("login");
    // The title can be well above the last few lines of a multi-choice prompt.
    await draw(
      [
        " Trust project folder?",
        " /path",
        "",
        " This allows pi to load .pi settings and resources, install missing project packages,",
        " and execute project extensions.",
        "",
        " → Trust",
        "   Trust parent folder (/)",
        "   Trust (this session only)",
        "   Do not trust",
        "   Do not trust (this session only)",
        "",
        " ↑↓ navigate  enter select  escape/ctrl+c cancel",
        "",
      ].join("\r\n"),
    );
    expect(promptState(screen, pi.id)).toBe("folder");
    await draw("esc to abort");
    expect(promptState(screen, pi.id)).toBe("busy");
    const draft = await draw("", "unfinished");
    expect(promptState(screen, pi.id)).toBe("blocked");
    expect(pi.pasted(empty, draft)).toBeFalse();
    const paste = await draw("", "[paste #1 +13 lines]");
    expect(pi.pasted(empty, paste)).toBeTrue();
    expect(pi.pasted(paste, paste)).toBeFalse();
    expect(pi.pasted(empty, await draw("", "[paste #2 2049 chars]"))).toBeTrue();
    expect(pi.pasted(empty, { ...paste, cursor: { ...paste.cursor, above: "" } })).toBeFalse();
    await draw("", "", "Unknown footer");
    expect(promptState(screen, pi.id)).toBe("unknown");
  } finally {
    screen.dispose();
  }
});

test("Pi preserves Markdown inside its rendered outer fence and acknowledges silence", async () => {
  const screen = new Terminal({ allowProposedApi: true, cols: 80, rows: 22 });
  const fence = "```";
  const body = ["Review **this**.", "", `${fence}ts`, "  const n = 1;", fence, "", "- Another line"];
  const rows = [
    " [ack=test]",
    " [answer=test]",
    "",
    ` ${fence}`,
    ...body.map((s) => `   ${s}`),
    ` ${fence}`,
    "",
    " [done=test]",
    " [ack=other]",
    " [done=other]",
  ];
  try {
    await new Promise<void>((resolve) =>
      screen.write(`\x1b[?1049h${rows.map((row) => row.padEnd(80)).join("\r\n")}`, resolve),
    );
    expect(readReply(screen, "test", {}, pi.replyLine)).toMatchObject({ acknowledged: true, text: body.join("\n") });
    expect(readReply(screen, "other", {}, pi.replyLine)).toMatchObject({ acknowledged: true, text: "" });
  } finally {
    screen.dispose();
  }
});
