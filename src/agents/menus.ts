import type { ModelStep } from "./adapter";

const up = "\x1b[A";
const down = "\x1b[B";
export const right = "\x1b[C";
export const left = "\x1b[D";

type Choice = { label: string; selected: boolean };

// Read the highlighted item on each redraw. Menu order and available
// models depend on the signed-in account.
export function move(choices: Choice[], wanted: string) {
  const index = choices.findIndex((c) => c.selected);
  const target = wanted ? choices.findIndex((c) => c.label === wanted) : index;
  const current = choices[index];
  if (!current || target < 0 || choices.filter((c) => c.selected).length !== 1) return;
  return { label: current.label, key: index === target ? "" : index > target ? up : down };
}

export function numbered(
  lines: string[],
  parse: (value: string) => string | undefined = (value) =>
    value.split(/\s{2,}/)[0]?.replace(/ \((current|default)\)$/, ""),
) {
  return lines.flatMap((line) => {
    const row = /^([›❯])?\s*\d+\.\s+(.+)$/.exec(line);
    if (!row) return [];
    const label = row[2] && parse(row[2]);
    return label ? [{ label, selected: !!row[1] }] : [];
  });
}

export function adjust(levels: string[], current: string, wanted: string) {
  if (!wanted || current === wanted) return "";
  const from = levels.indexOf(current);
  const to = levels.indexOf(wanted);
  if (from < 0 || to < 0) return;
  return from < to ? right : left;
}

// One step produces at most one key. Only the native menu can supply the
// next step. A repeated frame, unexpected dialog or timeout never presses Enter.
export abstract class Menu {
  protected phase: "start" | "command" | "models" | "levels" | "advanced" | "verify" = "start";
  private readonly visited = new Set<string>();
  constructor(
    private command: RegExp,
    protected model: string,
    protected effort: string,
  ) {}
  protected abstract choose(lines: string[], footer: string): string | undefined;
  protected abstract confirmed(lines: string[], footer: string): boolean;
  protected key(selection: string, key: string, next = this.phase) {
    const id = this.phase + selection + key;
    if (this.visited.has(id)) return;
    this.visited.add(id);
    this.phase = next;
    return key;
  }

  readonly next: ModelStep = (view, ready) => {
    if (this.phase === "start") {
      if (ready) return this.key("", "/model", "command");
      return;
    }
    const lines = view.text
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);
    const footer = lines.at(-1) ?? "";
    if (this.phase === "command") {
      const input = view.cursor.line.trim();
      if (input && /^[│┃]?\s*[❯›>]\s*\/model$/.test(input) && lines.slice(-14).some((s) => this.command.test(s)))
        return this.key("", "\r", "models");
      return;
    }
    if (this.phase === "verify") {
      if (!ready) return;
      return this.confirmed(lines, footer) ? true : undefined;
    }
    return this.choose(lines, footer);
  };
}
