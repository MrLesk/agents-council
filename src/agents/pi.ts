import type { AgentAdapter, TerminalView } from "./adapter";

function editor({ cursor, bracketedPaste }: TerminalView) {
  return bracketedPaste && !cursor.wrapped && /^─{4}/.test(cursor.above) && /^─{4}/.test(cursor.below);
}

/** Pi uses a bordered editor without a prompt character. */
export default {
  id: "pi",
  name: "Pi",
  color: "#d7a4ff",
  icon: "π",
  inspect(view) {
    const { text, cursor } = view;
    if (/No models available\. Use \/login|No (?:API key|credentials) .*\/login/i.test(text)) return "login";
    if (/esc to (?:abort|interrupt)|Working\.\.\./i.test(text.slice(-700))) return "busy";
    if (!editor(view) || cursor.line.trim() || cursor.column !== 0) return "blocked";
    return /(?:\d+(?:\.\d+)?%|\?)\/[\d.]+[km]?\b/i.test(text.split("\n").slice(-3).join("\n")) ? "ready" : "unknown";
  },
  // Pi rewrites the outer four-backtick fence to an indented triple fence.
  // Nested fences have the two extra spaces of the rendered code block.
  replyLine(line) {
    const row = line.trimEnd();
    return row === " ```" ? "" : row;
  },
  pasted(before, after) {
    const marker = /^\[paste #\d+ (?:\+\d+ lines|\d+ chars)\]$/;
    const line = after.cursor.line.trim();
    return (
      editor(after) && marker.test(line) && before.cursor.line.trim() !== line && after.cursor.column === line.length
    );
  },
} satisfies AgentAdapter;
