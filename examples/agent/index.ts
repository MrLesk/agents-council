import type { AgentAdapter } from "agents-council/adapter";

// Copy this file. Replace the ID and the checks for your CLI's empty editor.
// The default executable is the ID. Use command if your executable has another name.
export default {
  id: "example",
  name: "Example",
  icon: "E",
  color: "#2bada1",
  inspect({ cursor, bracketedPaste }) {
    if (!bracketedPaste || cursor.wrapped) return "blocked";
    if (cursor.column === 2 && cursor.before.trim() === "❯" && !cursor.after.trim()) return "ready";
    return "unknown";
  },
  // Optional. Keep Council's final [msg=...] tag intact.
  formatMessage({ text }) {
    return `Answer concisely.\n${text}`;
  },
  // Optional. Some terminals add a gutter in front of every response line.
  replyLine(line) {
    return line.replace(/^│ /, "");
  },
} satisfies AgentAdapter;
