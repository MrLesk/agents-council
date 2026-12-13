import { Command, InvalidArgumentError } from "commander";
import { version } from "../../package.json";
import { serveCouncil } from "../interfaces/chat/server";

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

const program = new Command()
  .name("council")
  .description("Open Agents Council with your local projects and chats.")
  .version(version, "-v, --version")
  .argument("[chat]", "optional alias for the web workspace")
  .option("-p, --port <number>", "local port", parsePort, 5123)
  .option("--no-open", "print the URL without opening a browser")
  .action((alias: string | undefined, options: { port: number; open: boolean }) => {
    if (alias && alias !== "chat") program.error(`Unknown command ${alias}. Run council --help.`);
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
  });

try {
  program.parse();
} catch (error) {
  program.error(error instanceof Error ? error.message : "Unable to start Agents Council.");
}
