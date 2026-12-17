import { expect, test } from "bun:test";
import { register, adapterFor, findAgent } from "./registry";
import { command, validPreferences } from "../core/protocol";
import { greetedAgent } from "../core/markers";
import { profiles } from "./catalog";
import { agentCommand } from "../core/terminal";

test("invalid modules and collisions cannot replace a registered agent", () => {
  const before = [...profiles.values()];
  const example = { id: "helper", name: "Helper", color: "#aabbcc", inspect: () => "ready" };
  for (const fields of [
    { id: "pi" },
    { id: "codex" },
    { name: "Claude" },
    { name: "Antigravity" },
    { id: "../file" },
    { id: "constructor" },
    { id: "__proto__" },
    { inspect: null },
    { formatMessage: true },
    { icon: [{ color: "red" }] },
    { color: "url(file)" },
    { command: "pi --model foo" },
    { command: "/bin/other" },
    { args: ["--model", "foo"] },
    { models: { x: "My Model" } },
    { modelEfforts: { missing: ["high"] }, configure: () => () => true },
  ]) {
    expect(() => register({ ...example, ...fields })).toThrow();
  }
  expect(() => register(example, "other")).toThrow();
  expect([...profiles.values()]).toEqual(before);
  expect(
    [...profiles.values()].every((item) => !("command" in item || "inspect" in item || "configure" in item)),
  ).toBeTrue();
});

test("agents must be registered before accepting a command, address or preferences", () => {
  const room = crypto.randomUUID();
  expect(findAgent("ANTIGRAVITY")).toBe("agy");
  expect(greetedAgent("Hi @Pi!")).toBe("pi");
  expect(greetedAgent("Hey Pi, why?")).toBeUndefined();
  expect(adapterFor("pi").id).toBe("pi");
  expect(validPreferences("pi", { model: "custom", effort: "" })).toBeFalse();
  for (const agent of ["node", "../agent", "constructor"]) {
    expect(command.safeParse({ type: "start", room, agent }).success).toBeFalse();
    expect(
      command.safeParse({ type: "send", turn: crypto.randomUUID(), room, text: "test", recipients: [{ agent }] })
        .success,
    ).toBeFalse();
    expect(() => agentCommand(agent)).toThrow();
  }
});
