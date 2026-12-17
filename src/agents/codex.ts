import type { AgentAdapter } from "./adapter";
import { arrowPrompt, trustFolder, pastedText } from "./prompt";
import { effortNames } from "./catalog";
import { Menu, move, numbered } from "./menus";

const models: Record<string, string> = {
  "gpt-6.3-astra": "GPT-6.3-Astra",
  "gpt-6.2-sol": "GPT-6.2-Sol",
  "gpt-6.2-astra": "GPT-6.2-Astra",
};
const efforts = ["low", "medium", "high", "xhigh", "max", "ultra"];

// The broad "hooks" notice is for display only. Match the entire native menu
// before using its explicit shortcut to skip without granting trust.
export function isCodexHookReview(text: string) {
  const menu = text.trim().replace(/\s+/gu, " ");
  const message = /^Hooks need review (?:1 hook is|\d+ hooks are) new or changed\. (.*)$/.exec(menu);
  return (
    message?.[1] ===
    "Hooks can run outside the sandbox after you trust them. › 1. Review hooks " +
      "2. Trust all and continue 3. Continue without trusting (hooks won't run) enter confirm · esc skip"
  );
}

// Escape skips this launch only. Never run the displayed installer or
// choose the persistent "Skip until next version" option.
export function isCodexUpdate(text: string) {
  const menu = text.trim().replace(/\s+/gu, " ");
  return /^Update available · [\d.]+ → [\d.]+ Release notes: https:\/\/github\.com\/openai\/codex\/releases\/latest › 1\. Update now \(runs `[^`]+`\) 2\. Skip 3\. Skip until next version enter continue · esc skip$/.test(
    menu,
  );
}

class CodexMenu extends Menu {
  protected choose(lines: string[], footer: string) {
    const session = footer === "enter default · s session · esc back";
    if (!session && footer !== "enter select · esc back") return;
    const advanced = this.phase === "advanced";
    const title =
      this.phase === "models"
        ? "Select Model and Effort"
        : advanced
          ? "Advanced Reasoning"
          : `Select Reasoning Level for ${this.model}`;
    const start = lines.lastIndexOf(title);
    if (start < 0) return;
    const choices = numbered(lines.slice(start + 1));
    if (this.phase === "models") {
      const choice = move(choices, this.model);
      if (!choice) return;
      if (choice.key) return this.key(choice.label, choice.key);
      this.model = choice.label;
      return this.key(choice.label, "\r", "levels");
    }
    const more = !advanced && (this.effort === "max" || this.effort === "ultra");
    const choice = move(choices, more ? "More reasoning…" : (effortNames[this.effort] ?? ""));
    if (!choice) return;
    if (choice.key) return this.key(choice.label, choice.key);
    if (choice.label === "More reasoning…" && !session) return this.key(choice.label, "\r", "advanced");
    if (session) return this.key(choice.label, "s", "verify");
  }

  protected confirmed(lines: string[]) {
    const status = lines.slice(-3).find((s) => s.startsWith(`${this.model} `));
    if (status && (!this.effort || status.split(/\s+/)[1] === this.effort)) return true;
    return false;
  }
}

export default {
  id: "codex",
  name: "Codex",
  color: "#abbaff",
  icon: [{ path: "M4 10Q4 6 8 6H24Q28 6 28 10V22Q28 26 24 26H8Q4 26 4 22Z M10 12l4 4-4 4m7 0h5", width: 2.7 }],
  models,
  efforts,
  pasted: pastedText,
  configure: ({ model, effort }) =>
    new CodexMenu(/^›\s*\/model\s+choose what model and reasoning effort/i, models[model] ?? "", effort).next,
  modelEfforts: { "gpt-6.3-astra": [...efforts, "persistent"] },
  escape(text) {
    if (isCodexHookReview(text)) return "hooks";
    if (isCodexUpdate(text)) return "update";
  },
  folder(text, cwd) {
    if (/repository root|open restricted/i.test(text)) return;
    return trustFolder(text, cwd, "Folder access", "Trust and continue", "Quit");
  },
  inspect(view) {
    const { text, startup } = view;
    if (/choose how you want to use codex/i.test(text)) return "login";
    if (
      startup &&
      /^\s*\? for shortcuts\s*$/m.test(text) &&
      text.includes("OpenAI Codex (v") &&
      !/permissions:|Context \d+%/i.test(text)
    )
      return "unknown";
    return arrowPrompt(view);
  },
} satisfies AgentAdapter;
