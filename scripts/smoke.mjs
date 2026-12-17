import assert from "node:assert/strict";
import { spawn, execFileSync } from "node:child_process";
import { once } from "node:events";
import { mkdtempSync, rmSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { setTimeout as delay } from "node:timers/promises";

const bin = resolve(process.argv[2] ?? (process.platform === "win32" ? "dist/council.exe" : "dist/council"));
const port = String(20000 + Math.floor(Math.random() * 25000));
const cwd = mkdtempSync(resolve(tmpdir(), "council-smoke-"));
process.env.HOME = cwd;
process.env.USERPROFILE = cwd;
process.on("exit", () => rmSync(cwd, { recursive: true, force: true }));

const url = `http://127.0.0.1:${port}/`;

const example = fileURLToPath(new URL("../examples/agent/index.ts", import.meta.url));
const agent = (...args) => execFileSync(bin, ["agent", ...args], { cwd, encoding: "utf8" });
assert.match(agent("list"), /^pi\tPi\tpi$/m);
agent("add", example);
assert.match(agent("list"), /^example\tExample\texample$/m);
agent("remove", "example");
assert.doesNotMatch(agent("list"), /^example\t/m);
const help = execFileSync(bin, ["--help"], { cwd, encoding: "utf8" });
assert.equal(execFileSync(bin, ["-h"], { cwd, encoding: "utf8" }), help);
for (const term of [
  "--no-open",
  "council agent add",
  "council ask --to",
  "council talk --to",
  "/to ",
  "/exit",
  "/model",
  "--independent",
  "--timeout",
  "--save",
  "--json",
  "stdin",
  "stdout",
  "replies",
]) {
  assert.ok(help.includes(term), `Missing ${term} in council --help`);
}
assert.match(execFileSync(bin, ["--version"], { cwd, encoding: "utf8" }), /^\d+\.\d+\.\d+/);
const child = spawn(bin, ["chat", "--port", port, "--no-open"], { cwd, stdio: ["ignore", "pipe", "inherit"] });
const exited = once(child, "exit");
let log = "";
child.stdout.on("data", (chunk) => {
  log += chunk;
});
try {
  for (let i = 0; i < 100 && !log.includes(url) && child.exitCode === null; i++) await delay(50);
  assert.ok(log.includes(url), log);
  const html = await (await fetch(url)).text();
  assert.match(html, /Agents Council/);
  const assets = Array.from(html.matchAll(/(?:src|href)="(\/[^"]+\.(?:js|css))"/g), (match) => match[1]);
  assert.ok(assets.length >= 2);
  for (const path of assets) {
    const res = await fetch(new URL(path, url));
    assert.ok(res.ok && (await res.text()).length > 0, path);
  }
  assert.equal((await fetch(new URL("ws", url))).status, 403);
  console.log("CLI, local adapter, embedded UI and origin checks passed.");
} finally {
  child.kill("SIGTERM");
  const force = setTimeout(() => child.kill("SIGKILL"), 4000);
  const [code] = await exited;
  clearTimeout(force);
  if (process.platform !== "win32") assert.equal(code, 0);
}
