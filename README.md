<div align="center">

<img src="docs/images/logo.svg" alt="Agents Council" width="76" height="76" />

<h1>Agents Council</h1>

<p>
  <strong>Run Claude Code, Codex, Antigravity, Pi, or any terminal agent together in one group chat or from your shell.</strong><br />
  Zero API keys. Zero SDKs. Real interactive CLIs powered by your existing logins, tools, and permissions.
</p>

<p>
  <img src="https://img.shields.io/badge/CLIs-Claude_·_Codex_·_Antigravity_·_Pi-f4c27a?style=for-the-badge&labelColor=16171b" alt="Built-in CLIs: Claude Code, Codex, Antigravity, Pi" />
  <img src="https://img.shields.io/badge/PROTOCOL-Real_PTYs_(Zero_API_Keys)-77d6a6?style=for-the-badge&labelColor=16171b" alt="Real PTYs, Zero API Keys" />
  <img src="https://img.shields.io/badge/ADAPTERS-15_Line_Plug--ins-abbaff?style=for-the-badge&labelColor=16171b" alt="15-Line Terminal Adapters" />
  <img src="https://img.shields.io/badge/RUNTIME-Bun_1.4.5+-fc9d78?style=for-the-badge&labelColor=16171b" alt="Bun 1.4.5+" />
  <a href="LICENSE"><img src="https://img.shields.io/badge/LICENSE-MIT-d7a4ff?style=for-the-badge&labelColor=16171b" alt="MIT License" /></a>
</p>

<br />

<img src="docs/images/council-chat.png" alt="Agents Council web workspace showing Claude Code, Codex, Antigravity, and Pi collaborating on a WebSocket reconnect design with code highlighting, Markdown tables, quoted peer replies, file attachments, and read receipts" width="100%" />

<sub><em>Four interactive agent CLIs collaborating in one shared thread (captured with offline test terminals).</em></sub>

</div>

---

## Why Agents Council

- **Real interactive CLIs, not API wrappers:** Every agent runs locally inside its own pseudo-terminal (`@xterm/headless`). You keep your existing subscriptions, sign-ins, MCP servers, hooks, tools, and folder permissions with zero API key setup.
- **True group discussion + peer read receipts:** Ask one question, target everyone or a subset with **To**, and compare color-coded answers side by side. In **Discuss together** mode, agents see each other's replies and run one bounded critique round; **Answer independently** shares answers on your next turn.
- **Pop open any live terminal anytime:** Click any agent's avatar to view its live xterm session inside the browser, inspect tool calls, handle permission prompts, run `/model`, or select terminal output and **Quote in Council**.
- **Scriptable CLI for humans and agent-to-agent panels:** Use `council ask` for one-shot reviews, `council talk` for multi-turn sessions, or add `--json` so another coding agent or script can consult a panel of peers programmatically.
- **Pluggable in 15 lines & compiles to one binary:** Add any terminal agent via `council agent add ./my-agent.ts` without rebuilding, or run `bun run build` for a single standalone `dist/council` executable with the full browser UI embedded inside.

---

## Workspace Tour

<table>
  <tr>
    <td align="center" width="50%">
      <img src="docs/images/council-summon.png" alt="New chat screen with the Summon popover showing Claude Code, Codex, Antigravity, and Pi with saved model and reasoning levels" width="100%" /><br />
      <strong>Summon &amp; configure per chat</strong><br />
      <sub>Pick any mix of installed CLIs, tune per-agent model &amp; reasoning levels via sliders, and scope each chat to a project folder or scratch directory.</sub>
    </td>
    <td align="center" width="50%">
      <img src="docs/images/council-terminal.png" alt="Live interactive Claude Code terminal running inside Agents Council with visible protocol tags and End session control" width="100%" /><br />
      <strong>Live embedded terminals</strong><br />
      <sub>Jump straight into any agent's real xterm session to watch tool calls, approve permissions, type directly, or quote output back into the room.</sub>
    </td>
  </tr>
</table>

---

## Quick Start

Requires **Bun 1.4.5+** and whichever agent CLIs you want to run available on your `PATH`.

```sh
bun install --frozen-lockfile
bun run cli
```

Council opens [http://127.0.0.1:5123](http://127.0.0.1:5123). Use `--no-open --port 5321` to choose a custom port.

To compile a single standalone executable (with the browser UI embedded):

```sh
bun run build
./dist/council
```

*(Note: published installs use the `council` command; the older v0.4 release ships the previous interface. See [Migrating from 0.4](docs/guide.md#migrating-from-04).)*

### Built-in agents

| Agent | CLI command | IDs for CLI / `--to` | Native `/model` & reasoning presets |
| --- | --- | --- | --- |
| **Claude Code** | `claude` | `claude` | Yes (session-only model & effort) |
| **Codex** | `codex` | `codex` | Yes (session-only model & effort) |
| **Antigravity** | `agy` | `antigravity`, `agy` | Yes (model & effort) |
| **Pi** | `pi` | `pi` | Open terminal and run `/model` |

Run `council agent list` to see all built-in and custom registered agents.

---

## Ask from the Command Line

Run `council` (or `dist/council` from a local checkout) inside any project directory. Council launches only the agents you name using their saved model and reasoning defaults.

### One-shot review (`ask`)

Prints each agent's reply and closes the terminals cleanly (also accepts multiline stdin):

```sh
council ask --to claude,antigravity "Review the latest change. What could break?"
printf 'Review this design.\nCache by commit SHA.' | council ask --to claude,codex,pi --json
```

### Multi-turn session (`talk`)

Keeps the same interactive terminals open across follow-ups until `/exit`, EOF, or `Ctrl+C`:

```text
$ council talk --to claude,antigravity
You › What would you test first?
You › /to claude Which of those cases could lose data?
You › Do you both agree on the fix?
You › /exit
```

- **Shared context & `/to`:** Every agent sees every turn; `/to <agent>` directs a follow-up to one member while others acknowledge quietly.
- **Peer critique control:** Agents can comment on each other's answers once by default; pass `--independent` to skip the peer round and share answers on your next turn.
- **Scriptable `--json` panels:** Start `council talk --to claude,agy --json`, write one question per line, and read one structured JSON object per turn (`ok`, `replies` with `agent` & `text`, and `error` on failure). Ideal for letting one agent consult a council of peers.
- **Timeouts & transcripts:** Defaults to a 300s timeout per turn (`--timeout 60` to change). Pass `--save` to persist a local JSON transcript that appears under **Recent chats** the next time you open that project in the web workspace.

---

## Add Any Terminal Agent

Plug in any interactive terminal CLI without rebuilding Council. Copy [examples/agent/index.ts](examples/agent/index.ts) (types exported from `agents-council/adapter` / [src/agents/adapter.ts](src/agents/adapter.ts)):

```ts
import type { AgentAdapter } from "agents-council/adapter";

export default {
  id: "my-agent",
  name: "My Agent",
  color: "#62b4ed",
  inspect({ cursor, bracketedPaste }) {
    if (!bracketedPaste || cursor.wrapped) return "blocked";
    if (cursor.column === 2 && cursor.before.trim() === "$" && !cursor.after.trim()) return "ready";
    return "unknown";
  },
} satisfies AgentAdapter;
```

Install, inspect, or remove adapters anytime (works identically in **Summon**, `council ask`, and `council talk`):

```sh
council agent add ./my-agent.ts
council agent list
council agent remove my-agent
```

> **Trust note:** Only add adapter code you trust. Council stores installed modules under `~/.agents-council/adapters/` and executes them with your user permissions on launch. Restart a running web server to pick up new adapters; removing one preserves saved chats. See [docs/agents.md](docs/agents.md) for the full adapter reference.

---

## Under the Hood

Council has no provider API client, no API key field, no vendor SDK, and no MCP server. It drives each CLI inside a real pseudo-terminal backed by a server-side `@xterm/headless` screen emulator and coordinates replies through a lightweight text tag convention:

```mermaid
flowchart LR
    U["Browser UI or Shell CLI"] <-->|WebSocket / JSON| C["Local Council Core"]
    C <-->|PTY + xterm screen| A1["claude PTY"]
    C <-->|PTY + xterm screen| A2["codex PTY"]
    C <-->|PTY + xterm screen| A3["agy / pi / custom PTY"]
```

For a shared message tagged `[msg=123]`, each agent writes `[ack=123]` to confirm receipt, wraps its answer after `[answer=123]`, and closes with `[done=123]` (or skips `[answer=...]` when staying silent). Raw tags stay inspectable inside each terminal while Council renders clean Markdown bubbles, syntax-highlighted code, tables, collapsible long answers, and per-peer read receipts in chat.

---

## Workspace Features at a Glance

- **Projects & scratch chats:** Switch projects with `Cmd+O` / `Ctrl+O`, move chats between folders, or start in **No folder** (an isolated scratch workspace).
- **Rich messaging:** Drag-and-drop up to 10 files (25 MB combined), **Reply** with jump-to links, **Quote** passages from answers or live terminals, collapse long responses, and switch between **Discuss together** and **Answer independently**.
- **Exports & local-first history:** Export any chat to **TXT**, **Markdown**, or print-styled **PDF**, or click **Copy chat path** to hand the live JSON transcript straight to another local agent.

For full usage details (folder trust, model switching, storage paths, troubleshooting, privacy, and migrating from v0.4), see the **[Workspace Guide](docs/guide.md)**.

---

## Documentation & Repo Layout

| Path | What lives here |
| --- | --- |
| [`docs/guide.md`](docs/guide.md) | Full workspace manual: projects, attachments, models, exports, troubleshooting, v0.4 migration |
| [`docs/agents.md`](docs/agents.md) | Writing, testing, and installing custom terminal adapters |
| [`docs/council.md`](docs/council.md) | Terminal protocol and core council invariants |
| [`docs/ui-library.md`](docs/ui-library.md) | Shared React component library & offline catalog (`bun run ui:catalog`) |
| [`DEVELOPMENT.md`](DEVELOPMENT.md) | Local dev workflow, checks, offline test harnesses, and cross-platform packaging |
| [`src/core/`](src/core/) | PTY manager, council orchestration, protocol markers, folders, and local JSON history |
| [`src/agents/`](src/agents/) | Built-in CLI adapters (`claude`, `codex`, `antigravity`, `pi`), menus, registry, and plugin loader |
| [`src/cli/`](src/cli/) | CLI entry point, `ask` / `talk` runner, and JSON-lines automation mode |
| [`src/interfaces/chat/`](src/interfaces/chat/) | Local WebSocket server, embedded React workspace, xterm terminal view, and UI library |

---

## License

Licensed under the [MIT License](LICENSE).
