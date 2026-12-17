// Small native-looking menus for the offline PTY. Unexpected keystrokes
// (including a chat paste while a picker is open) fail the fixture.
export function modelMenu(agent: string, mode: string | undefined, print: (s: string) => void, idle: () => void) {
  const codex = agent === "codex";
  const claude = agent === "claude";
  const arrow = codex ? "›" : claude ? "❯" : ">";
  const models = codex
    ? ["GPT-6.3-Astra", "GPT-6.2-Sol", "GPT-6.2-Astra"]
    : claude
      ? ["Opus 5.5", "Fable 5.2", "Sonnet 5.5", "Haiku 5.5"]
      : ["Gemini 4 Neon", "Gemini 4 Carbon", "Gemini 4 Hydrogen"];
  const levels = ["low", "medium", "high", "xhigh", "max"];
  let step = "";
  let model = 0;
  let level = 1;
  let advanced = 0;
  const more = ["Max", "Ultra"];
  function draw() {
    const index = step === "levels" ? level : step === "advanced" ? advanced : model;
    const items =
      step === "levels"
        ? ["Low", "Medium", "High", "Extra high", "More reasoning…"]
        : step === "advanced"
          ? more
          : models;
    const rows = items.map((name, i) => `${i === index ? arrow : " "} ${codex || claude ? `${i + 1}. ` : ""}${name}`);
    if (codex) {
      rows.unshift(
        step === "levels"
          ? `Select Reasoning Level for ${models[model]}`
          : step === "advanced"
            ? "Advanced Reasoning"
            : "Select Model and Effort",
      );
      rows.push(
        step === "models" || (step === "levels" && level === 4)
          ? "enter select · esc back"
          : "enter default · s session · esc back",
      );
    } else if (claude) {
      rows.unshift("Select model");
      rows.push(
        `● ${levels[level]} effort ←/→ to adjust`,
        "↑/↓ to navigate · s to use this session only · enter to save · esc to cancel",
      );
    } else {
      rows.unshift("Switch Model", "Search:");
      const dots = levels
        .slice(0, 4)
        .map((_, i) => (i < level ? "●" : i === level ? "◉" : "○"))
        .join("━━━");
      rows.push(
        `Effort  ◂  ${dots}  ▸`,
        "low   medium   high   xhigh",
        "Keyboard: ↑/↓ Navigate  ←/→ Effort  enter Select  esc Go Back",
        "auto · Gemini 4 Neon · medium",
      );
    }
    print(`\x1b[2J\x1b[H${rows.join("\r\n")}`);
  }
  return (key: string) => {
    if (!step) {
      if (key !== "/model") return false;
      step = "command";
      const command = codex
        ? "choose what model and reasoning effort to use"
        : claude
          ? "Switch model (currently Opus 5.5)"
          : "Set a model, or run a single prompt on another model";
      print(`\x1b[K/model\r\n${arrow} /model  ${command}\x1b[A\r\x1b[8C`);
      return true;
    }
    if (key === "\x1b") {
      step = "";
      print("\x1b[2J\x1b[HMenu dismissed");
      idle();
      return true;
    }
    if (step === "command" && key === "\r") {
      if (mode === "model-blocked") {
        print("\x1b[2J\x1b[HAllow this command? [y/n]");
        step = "blocked";
        return true;
      }
      step = "models";
    } else if (key === "\x1b[A" || key === "\x1b[B") {
      const delta = key.endsWith("A") ? -1 : 1;
      if (step === "models") model += delta;
      else if (step === "levels") level += delta;
      else if (step === "advanced") advanced += delta;
      else process.exit(9);
    } else if (!codex && (key === "\x1b[C" || key === "\x1b[D")) {
      level += key.endsWith("C") ? 1 : -1;
    } else if (codex && step === "models" && key === "\r") step = "levels";
    else if (codex && step === "levels" && level === 4 && key === "\r") step = "advanced";
    else if (
      (codex && key === "s" && (step === "levels" || step === "advanced")) ||
      (!codex && step === "models" && key === (claude ? "s" : "\r"))
    ) {
      const effort = step === "advanced" ? more[advanced]?.toLowerCase() : levels[level];
      const label = models[model];
      step = "";
      print(`\x1b[2J\x1b[H${agent} ready · ${process.pid} · ${process.cwd()}\r\nApplied ${label} ${effort}\r\n`);
      if (claude) print(`⎿  Set model to ${label} for this session only with ${effort} effort`);
      idle();
      if (!claude)
        print(
          `\r\n${codex ? `${label} ${effort} · Context 0% used` : `auto · ${label} · ${effort}`}\x1b[A\r\x1b[${codex ? 2 : 4}C`,
        );
      return true;
    } else process.exit(9);
    draw();
    return true;
  };
}
