import type { AgentAdapter } from "./adapter";
import { arrowPrompt, framed, trustFolder, pastedText } from "./prompt";
import { Menu, move, numbered, adjust } from "./menus";

const models: Record<string, string> = { opus: "Opus", sonnet: "Sonnet", fable: "Fable", haiku: "Haiku" };
const efforts = ["low", "medium", "high", "xhigh", "max"];

class ClaudeMenu extends Menu {
  protected choose(lines: string[], footer: string) {
    const start = lines.lastIndexOf("Select model");
    if (start < 0 || !footer.endsWith("s to use this session only · enter to save · esc to cancel")) return;
    const menu = lines.slice(start + 1);
    const choice = move(
      numbered(menu, (value) => value.match(/^(Opus|Fable|Sonnet|Haiku|Default)\b/)?.[1]),
      this.model,
    );
    if (!choice) return;
    if (choice.key) return this.key(choice.label, choice.key);
    const current =
      menu
        .join("\n")
        .match(/\b(low|medium|high|xhigh|max) effort\b/i)?.[1]
        ?.toLowerCase() ?? "";
    const key = adjust(efforts, current, this.effort);
    if (key === undefined) return;
    return key ? this.key(choice.label + current, key) : this.key(choice.label + current, "s", "verify");
  }

  protected confirmed(lines: string[]) {
    const status = lines.slice(-10).findLast((s) => /^⎿\s+Set model to /.test(s));
    if (
      status &&
      (!this.model || status.includes(`Set model to ${this.model}`)) &&
      (!this.effort || status.match(/\b(\w+) effort\b/i)?.[1]?.toLowerCase() === this.effort)
    )
      return true;
    return false;
  }
}

export default {
  id: "claude",
  name: "Claude Code",
  color: "#fc9d78",
  icon: [
    {
      path: "M3 16H29 M4.7 9.5L27.3 22.5 M9.5 4.7L22.5 27.3 M16 3V29 M22.5 4.7L9.5 27.3 M27.3 9.5L4.7 22.5",
      width: 3.2,
    },
  ],
  models,
  efforts,
  pasted: pastedText,
  configure: ({ model, effort }) => new ClaudeMenu(/^❯\s*\/model\s+Switch model\b/i, models[model] ?? "", effort).next,
  colorHints: true,
  folder: trustFolder,
  inspect(view) {
    const hint = view.startup && framed(view) && /^❯\u00a0Try "[^"]+"$/u.test(view.cursor.line.trim());
    return arrowPrompt(view, hint);
  },
} satisfies AgentAdapter;
