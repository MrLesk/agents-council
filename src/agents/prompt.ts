import type { TerminalView, PromptState } from "./adapter";

// Only offer shortcuts when the CLI names the exact launch folder and
// displays both choices. Some versions put the refusal first.
export function trustFolder(
  text: string,
  cwd: string,
  title = "Accessing workspace:",
  yes = "Yes, I trust this folder",
  no = "No, exit",
) {
  const rows = text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  const header = rows.indexOf(title);
  if (header < 0 || rows[header + 1] !== cwd) return;
  const items = rows.map((row) => row.replace(/^[❯›>]\s*/, "").replace(/^[12]\.\s+/, ""));
  const accept = items.indexOf(yes);
  const refuse = items.indexOf(no);
  if (Math.min(accept, refuse) <= header + 1 || Math.abs(accept - refuse) !== 1) return;
  const footer = rows[Math.max(accept, refuse) + 1];
  if (!footer || !/enter (?:to )?(?:confirm|continue)/i.test(footer)) return;
  const selected = rows.flatMap((row, i) => (/^[❯›>]/.test(row) ? [i] : []));
  if (selected.length !== 1 || (selected[0] !== accept && selected[0] !== refuse)) return;
  return { selected: selected[0] === accept, acceptFirst: accept < refuse };
}

export function pastedText(before: TerminalView, after: TerminalView) {
  const paste = /\[pasted (?:text|content)[^\]]*\]/i;
  return paste.test(after.text) && !paste.test(before.text);
}

export function framed({ cursor, bracketedPaste }: TerminalView) {
  return bracketedPaste && cursor.column === 2 && cursor.above.startsWith("────") && cursor.below.startsWith("────");
}

export function arrowPrompt({ cursor }: TerminalView, hint = false): PromptState {
  if (cursor.wrapped) return "blocked";
  const marker = /^[│┃]?\s*[›❯>➜❱»]/u;
  const line = cursor.line.trim();
  if (!marker.test(line)) return "unknown";
  const left = cursor.before.trim();
  // Some CLIs paint their own cursor. Offer confirmation for a bare prompt
  // with no real cursor after it, without treating it as ready automatically.
  if (!left && !line.replace(marker, "").trim()) return "unknown";
  if (!marker.test(left) || left.replace(marker, "").trim()) return "blocked";
  const right = cursor.after.replace(/[│┃]$/u, "").trim();
  if (!right) return "ready";
  if (/^\d+[.)]|^\[|^[✔✓]/u.test(right)) return "blocked";
  return hint || cursor.dimHint ? "ready" : "blocked";
}
