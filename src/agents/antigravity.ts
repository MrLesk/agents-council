import type { AgentAdapter } from "./adapter";
import { arrowPrompt, framed, trustFolder, pastedText } from "./prompt";
import { Menu, move, adjust, left, right } from "./menus";

const models: Record<string, string> = {
  "gemini-4-neon": "Gemini 4 Neon",
  "gemini-4-carbon": "Gemini 4 Carbon",
  "gemini-4-hydrogen": "Gemini 4 Hydrogen",
  "gemini-pro-orchestrator-neon": "Orchestrator (Neon)",
  "gemini-pro-orchestrator": "Orchestrator (Carbon)",
  "gemini-pro-orchestrator-argon": "Orchestrator (Argon)",
  "claude-opus-5-5": "Claude Opus 5.5",
  "claude-sonnet-5-5": "Claude Sonnet 5.5",
};
const efforts = ["low", "medium", "high"];

class AntigravityMenu extends Menu {
  protected choose(lines: string[]) {
    const start = lines.lastIndexOf("Switch Model");
    const footer = lines.at(-2);
    if (start < 0 || !footer?.startsWith("Keyboard: ↑/↓ Navigate") || !footer.endsWith("enter Select  esc Go Back"))
      return;
    const menu = lines.slice(start + 1, -2);
    const choices = menu.flatMap((line) => {
      const row = /^(>\s+)?((?:Gemini|Claude) [\w. ]+|Orchestrator)(?:\s+\(current\))?$/.exec(line);
      return row?.[2] ? [{ label: row[2].trim(), selected: !!row[1] }] : [];
    });
    const planner = this.model.match(/^Orchestrator \((.+)\)$/)?.[1];
    const choice = move(choices, planner ? "Orchestrator" : this.model);
    if (!choice) return;
    if (choice.key) return this.key(choice.label, choice.key);
    if (!this.model) this.model = choice.label;
    if (choice.label === "Orchestrator") {
      const option = menu.find((s) => s.startsWith("▸ Planner"))?.match(/\[([^\]]+)\]\s+▸\s+(\d+) of (\d+)/);
      const current = option?.[1];
      if (!current || !planner || !footer.includes("←/→ Planner")) return;
      if (current !== planner && current !== `Gemini 4 ${planner}`) {
        // The planner list varies by account. Walk to the first option and
        // then to the last, confirming only an exact label.
        if (option[2] === "1") this.plannerDirection = right;
        if (this.plannerDirection === right && option[2] === option[3]) return;
        return this.key(current, this.plannerDirection);
      }
    } else if (this.effort) {
      const row = menu.findIndex((s) => s.startsWith("Effort") && s.includes("◉"));
      const slider = menu[row];
      if (!slider || !footer.includes("←/→ Effort")) return;
      const levels = menu[row + 1]?.split(/\s+/) ?? [];
      const current = levels[slider.split("●").length - 1];
      if (!current) return;
      const key = adjust(levels, current, this.effort);
      if (key === undefined) return;
      if (key) return this.key(choice.label + current, key);
    }
    return this.key(choice.label, "\r", "verify");
  }
  private plannerDirection = left;
  protected confirmed(lines: string[], footer: string) {
    if (this.model.startsWith("Orchestrator")) {
      if (footer.includes("Orchestrator") || lines.slice(-8).some((s) => s.includes("Model set to Orchestrator")))
        return true;
    } else if (footer.includes(`${this.model} · `) && (!this.effort || footer.endsWith(`· ${this.effort}`)))
      return true;
    return false;
  }
}

export default {
  id: "agy",
  name: "Antigravity",
  color: "#76dcb6",
  icon: [
    { path: "M3 25C10 22 9 6 16 6", color: "#6dacff", width: 4.3 },
    { path: "M16 6C23 6 22 22 29 25", color: "#7ee1b3", width: 4.3 },
    { path: "M12.5 8Q16 3.8 19.5 8", color: "#ffd476", width: 4.3 },
    { path: "M3 25Q5 24 6 22", color: "#ff8778", width: 4.3 },
  ],
  models,
  efforts,
  pasted: pastedText,
  configure: ({ model, effort }) =>
    new AntigravityMenu(/^>\s*\/model\s+Set a model\b/i, models[model] ?? "", effort).next,
  colorHints: true,
  folder: trustFolder,
  modelEfforts: {
    "gemini-4-neon": [...efforts, "xhigh"],
    "gemini-4-hydrogen": [...efforts, "xhigh"],
    "gemini-pro-orchestrator-neon": [],
    "gemini-pro-orchestrator": [],
    "gemini-pro-orchestrator-argon": [],
  },
  inspect(view) {
    const { startup, text, cursor } = view;
    // The CLI paints an editor before loading the mode and permissions.
    if (
      startup &&
      /^\s*\? for shortcuts(?:[ \t]+(?:Gemini|Claude|Orchestrator)\b.*)?$/m.test(text) &&
      text.includes("Antigravity CLI") &&
      /^>\s*$/m.test(text)
    )
      return "unknown";
    const right = cursor.after.trim();
    const hint = "Auto mode: edits & safe commands auto-approved (shift+tab to cycle)";
    const autoHint =
      framed(view) &&
      cursor.line.trim().startsWith("> Auto mode:") &&
      (right === hint || (right.endsWith("...") && hint.startsWith(right.slice(0, -3))));
    return arrowPrompt(view, autoHint && ((startup && right === hint) || cursor.grayHint));
  },
} satisfies AgentAdapter;
