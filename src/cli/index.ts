import { createInterface } from "node:readline";
import { Command, InvalidArgumentError } from "commander";
import { version } from "../../package.json";
import { serveCouncil } from "../interfaces/chat/server";
import { messageLimit, names } from "../core/protocol";
import { consultation, recipients, type Result } from "./ask";

function parsePort(value: string) {
  const port = Number(value);
  if (!/^\d+$/.test(value) || port < 1 || port > 65535)
    throw new InvalidArgumentError("Use a port between 1 and 65535.");
  return port;
}

function openBrowser(url: string) {
  const launcher = process.platform === "darwin" ? "open" : process.platform === "win32" ? "explorer.exe" : "xdg-open";
  const failed = () => console.warn("Open the address above in your browser.");
  try {
    const child = Bun.spawn([launcher, url], { stdin: "ignore", stdout: "ignore", stderr: "ignore" });
    child.exited.then((code) => {
      if (code !== 0 && process.platform !== "win32") failed();
    });
    child.unref();
  } catch {
    failed();
  }
}

const defaultTimeout = "300";
const askGuide = `Ask one question
  council ask --to claude,antigravity "Review this change. What could break?"
  council ask --to codex --json < question.txt

  Pass a question in quotes or pipe in one multiline question. Council prints
  the answers and closes the agents. Each new call starts fresh.`;

const talkGuide = `Keep a conversation open
  council talk --to claude,antigravity --save

  Type one question per line. The same agents remember earlier turns.
  Everyone sees each question. Use /to to choose who should answer just
  that question. The next question goes to the whole group again.

    What would you test first?
    /to claude Which case could lose data?
    Do you both agree on the fix?
    /exit

  Type /exit or close input to finish. Ctrl+C interrupts the current turn.`;

const program = new Command()
  .name("council")
  .description("Run council to open the browser, or use ask and talk from your project folder.")
  .version(version, "-v, --version")
  .option("-p, --port <number>", "local web server port", parsePort, 5123)
  .option("--no-open", "print the URL without opening a browser")
  .addHelpText(
    "after",
    `
${askGuide}

${talkGuide}

Choosing agents
  Both commands require --to. List one or more agents separated by commas.
  Use claude, codex or antigravity (also agy). Council runs the installed
  commands in this folder with your saved model and reasoning settings.
  To sign in or review folder access, run claude, codex or agy here first.

How agents share replies
  Agents can comment on each other's answers once per question. Each message
  can count toward your plan. Use --independent to skip the extra round and
  share answers with your next question instead.

Limits
  Use --timeout 60 to wait up to a minute per question (default ${defaultTimeout} seconds).
  Each question can contain up to ${messageLimit} characters.

Saving a chat
  By default, ask and talk leave no Council transcript. Each agent may keep
  its own history. Add --save to write a local transcript on exit. Council
  prints the path to stderr. Open the project's Recent chats the next time
  the web server starts to read it. Live agent memory ends when you exit.

For scripts and other agents
  council talk --to claude,agy --json

  Write one plain-text question per line to stdin. Read one JSON object per
  question from stdout. Keep the process open for follow-ups. For one result,
  use council ask with --json.

  Each result has an "ok" flag and a "replies" array. Example array entry
    {"agent":"agy","acknowledged":true,"ref":"019bad50fbe1","text":"Ready"}

  Empty "text" means the agent stayed silent. "replyTo" links to another
  reply's "ref". If "ok" is false, check "error" on the result and on each
  reply. Council returns completed answers and exits with a nonzero code.
  Check stderr for save errors.`,
  );

program.action(openWorkspace);
program.command("chat").description("Open the browser workspace (default)").action(openWorkspace);

function openWorkspace() {
  const options = program.opts<{ port: number; open: boolean }>();
  const app = serveCouncil(options.port);
  console.log(`Agents Council  ${app.url}\nPress Ctrl+C to stop Council and all running agents.`);
  if (options.open) openBrowser(app.url.href);
  let closing = false;
  const shutdown = async () => {
    if (closing) return;
    closing = true;
    await app.stop();
    process.exit(0);
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
  process.on("SIGHUP", shutdown);
}

async function question(text?: string) {
  if (text !== undefined) return text.trim();
  if (process.stdin.isTTY) throw new Error("Provide a question or pipe it into council ask.");
  let input = "";
  process.stdin.setEncoding("utf8");
  for await (const chunk of process.stdin) {
    input += chunk;
    if (input.length > messageLimit + 2) throw new Error(`Keep your question under ${messageLimit} characters.`);
  }
  return input.trim();
}

function report(result: Result, json: boolean) {
  if (!result.ok) process.exitCode = 1;
  if (json) return console.log(JSON.stringify(result));
  if (result.error) console.error(result.error);
  const messages = [];
  for (const reply of result.replies) {
    if (reply.error) console.error(`${names[reply.agent]} — ${reply.error}`);
    else if (reply.text) {
      const parent = result.replies.find((p) => p.ref === reply.replyTo);
      const label = parent ? `${names[reply.agent]} to ${names[parent.agent]}` : names[reply.agent];
      messages.push(`${label}\n${reply.text}`);
    }
  }
  if (messages.length) console.log(messages.join("\n\n"));
  else if (result.ok) console.log("The agents finished without a reply.");
}

type Options = { to?: string; timeout: string; independent?: boolean; json?: boolean; save?: boolean };

function feedback(name: string) {
  return program
    .command(name)
    .option("--to <agents>", "comma-separated agents (claude, codex, antigravity or agy)")
    .option("--independent", "skip the extra round of comments on each other’s answers")
    .option("--timeout <seconds>", "maximum wait per question", defaultTimeout)
    .option("--save", "save this conversation to the project’s chat history on exit")
    .option("--json", "print one JSON result per question");
}

feedback("ask")
  .description("Ask once and close the agents.")
  .argument("[question]")
  .addHelpText("after", `\n${askGuide}`)
  .action((input, options) => run(options, false, input));

feedback("talk")
  .description("Keep the same agents for follow-up questions.")
  .addHelpText("after", `\n${talkGuide}`)
  .action((options) => run(options, true));

async function run(options: Options, talk: boolean, input?: string) {
  const json = !!options.json;
  try {
    const timeout = Number(options.timeout);
    if (!Number.isInteger(timeout) || timeout < 1 || timeout > 86400)
      throw new Error("Use a timeout of 1 to 86400 seconds.");
    const group = recipients(options.to);
    // Let the OS handle cancellation while waiting for piped text. There are no agents to close yet.
    const first = talk ? undefined : await question(input);
    const controller = new AbortController();
    const chat = consultation(group, !!options.independent, timeout, controller.signal);
    const cancel = () => controller.abort();
    const signals = ["SIGINT", "SIGTERM", "SIGHUP"] as const;
    const prompt = process.stdin.isTTY && !json;
    const lines = talk
      ? createInterface({
          input: process.stdin,
          output: prompt ? process.stderr : undefined,
          terminal: prompt,
          crlfDelay: Infinity,
          prompt: "You › ",
          signal: controller.signal,
        })
      : undefined;
    lines?.on("SIGINT", cancel);
    for (const signal of signals) process.on(signal, cancel);
    try {
      if (!lines) return report(await chat.ask(first ?? ""), json);
      if (prompt) {
        console.error(`Talking with ${group.map((a) => names[a]).join(", ")}. Type /exit to finish.`);
        lines.prompt();
      }
      for await (const line of lines) {
        const text = line.trim();
        if (controller.signal.aborted || text === "/exit") break;
        if (text) {
          const direct = /^\/to\s+(\S+)\s+(.+)$/.exec(text);
          if (/^\/to(?:\s|$)/.test(text) && !direct) throw new Error("Use /to claude <question>.");
          const result = await chat.ask(direct?.[2] ?? text, direct ? recipients(direct[1]) : group);
          report(result, json);
          if (!result.ok) break;
        }
        if (prompt) lines.prompt();
      }
    } finally {
      lines?.close();
      try {
        const path = await chat.close(!!options.save);
        if (path) console.error(`Saved chat to ${path}`);
      } catch {
        // A storage error is separate from the result already sent to stdout.
        process.exitCode = 1;
        console.error("Couldn’t save the chat. Check disk space and folder permissions.");
      } finally {
        for (const signal of signals) process.off(signal, cancel);
      }
    }
  } catch (error) {
    report({ ok: false, replies: [], error: error instanceof Error ? error.message : "The question failed." }, json);
  }
}

try {
  await program.parseAsync();
} catch (error) {
  program.error(error instanceof Error ? error.message : "Unable to start Agents Council.");
}
