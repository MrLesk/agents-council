import { expect, test } from "bun:test";
import { Terminal } from "@xterm/headless";
import { adapterFor } from "../agents/registry";
import { promptState, terminalView } from "./markers";
import type { Agent } from "./protocol";

async function picker(agent: Agent, model: string, effort: string) {
  const screen = new Terminal({ allowProposedApi: true, cols: 110, rows: 24 });
  const action = adapterFor(agent).configure?.({ model, effort });
  if (!action) throw new Error("Missing model picker");
  const draw = async (...rows: string[]) => {
    await new Promise<void>((done) => screen.write(`\x1b[2J\x1b[H${rows.join("\r\n")}`, done));
    return action(terminalView(screen), promptState(screen, agent) === "ready");
  };
  expect(await draw("› my draft")).toBeUndefined();
  expect(await draw("› ")).toBe("/model");
  expect(await draw("› /model")).toBeUndefined();
  return { draw, close: () => screen.dispose() };
}

test("Codex only follows the highlighted model and uses the session shortcut once", async () => {
  const { draw, close } = await picker("codex", "gpt-6.2-sol", "high");
  try {
    expect(await draw("› /model  choose what model and reasoning effort to use", "› /model")).toBe("\r");
    const models = (first: string, second: string) =>
      draw("Select Model and Effort", first, second, "enter select · esc back");
    expect(await models("› 1. GPT-6.3-Astra", "  2. Other")).toBeUndefined();
    expect(await models("› 1. GPT-6.3-Astra", "› 2. GPT-6.2-Sol")).toBeUndefined();
    expect(await models("› 1. GPT-6.3-Astra", "  2. GPT-6.2-Sol")).toBe("\x1b[B");
    expect(await models("› 1. GPT-6.3-Astra", "  2. GPT-6.2-Sol")).toBeUndefined();
    expect(await models("  1. GPT-6.3-Astra", "› 2. GPT-6.2-Sol")).toBe("\r");
    const levels = (footer: string) => draw("Select Reasoning Level for GPT-6.2-Sol", "› 3. High", footer);
    expect(await levels("enter select · esc back")).toBeUndefined();
    expect(await levels("enter default · s session · esc back")).toBe("s");
    expect(await levels("enter default · s session · esc back")).toBeUndefined();
    expect(await draw("GPT-6.2-Sol medium · Context 0% used", "› ")).toBeUndefined();
    expect(await draw("GPT-6.2-Sol high · Context 0% used", "› ")).toBeTrue();
  } finally {
    close();
  }
});

test("Claude must confirm the requested effort, even when only the effort was saved", async () => {
  const { draw, close } = await picker("claude", "", "high");
  try {
    expect(await draw("❯ /model  Switch model", "❯ /model")).toBe("\r");
    const effort = (value: string) =>
      draw(
        "Select model",
        "❯ 2. Opus 5.5",
        `${value} effort`,
        "s to use this session only · enter to save · esc to cancel",
      );
    expect(await effort("xHigh")).toBe("\x1b[D");
    expect(await effort("High")).toBe("s");
    const confirm = (value: string) =>
      draw(`⎿  Set model to Opus 5.5 for this session only with ${value} effort`, "❯ ");
    expect(await confirm("xhigh")).toBeUndefined();
    expect(await confirm("high")).toBeTrue();
  } finally {
    close();
  }
});

test("Antigravity checks the named planner instead of assuming its position", async () => {
  const { draw, close } = await picker("agy", "gemini-pro-orchestrator", "");
  try {
    expect(await draw("> /model  Set a model", "> /model")).toBe("\r");
    const planner = (name: string, index: number) =>
      draw(
        "Switch Model",
        "> Orchestrator",
        `▸ Planner   ◂ [${name}] ▸    ${index} of 3`,
        "Keyboard: ↑/↓ Navigate  ←/→ Planner  tab Next Field  enter Select  esc Go Back",
        "auto · Gemini 4 Neon · high",
      );
    expect(await planner("Claude Opus 5.5", 3)).toBe("\x1b[D");
    expect(await planner("Gemini 4 Carbon", 2)).toBe("\r");
    expect(await draw("Model set to Orchestrator", "> ")).toBeTrue();
  } finally {
    close();
  }
});
