# Add a terminal agent

An adapter tells Council how to recognize your CLI's input box and read its replies. It can also adjust the outgoing text and drive a native settings menu. The same file works in **Summon**, `council ask` and `council talk`.

Start with the [copyable example](../examples/agent/index.ts). The full [TypeScript interface](../src/agents/adapter.ts) has no runtime dependencies. See [Pi](../src/agents/pi.ts) for a real editor that hides long pastes, or [Codex](../src/agents/codex.ts) for an interactive model menu.

## Try it locally

1. Check that the CLI works by typing its command in a terminal. Complete any sign-in there.
2. Copy the example. Give it a unique ID, a name and a color. Match the empty prompt your CLI actually draws.
3. Add the file and start a new Council process. These commands use the compiled binary from the repository root.

```sh
bun run build
cp examples/agent/index.ts my-agent.ts
# Edit my-agent.ts first. This example assumes the ID is my-agent.
dist/council agent add ./my-agent.ts
dist/council agent list
dist/council --no-open
```

Open the printed address and choose **Summon**. Choose the new agent and open its terminal. Check the prompt and any sign-in requests. Sending a question uses the account configured in that CLI.

```sh
dist/council ask --to my-agent "What is 2 + 2?"
dist/council talk --to my-agent,pi
dist/council agent remove my-agent
```

Use `council` in place of `dist/council` with an installed release that supports adapters. Adding an adapter does not install its CLI. If the command is missing, make it available on `PATH` and restart the server.

To try a modified version of Pi, copy [pi.ts](../src/agents/pi.ts) into your own module. Use a different ID and name, for example `pi-dev` and `Pi Dev`, set `command: "pi"` and change the type import to `agents-council/adapter`. You can now test your version alongside the bundled one.

**Only install code you trust.** Adding a file runs it with your user permissions. Council stores a copy under `~/.agents-council/adapters/<id>.mjs` and runs it in the Council process on later launches. There is no sandbox. The adapter can see chat text and terminal output. Review it before installation. Council never searches the current project for adapters. To update a file, remove the old ID and add the revised file. Restart an open server to pick up changes.

Removing an adapter keeps saved messages, receipts and settings. The chat can continue with the remaining agents. Reinstalling the same ID restores its place the next time Council loads that chat. Keep the ID stable.

## Smallest useful adapter

Export one object as the default export of a single `.ts`, `.js` or `.mjs` file. This example assumes the command is `my-agent` and its editor shows a dollar sign and a space when empty.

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

The type import is optional. For a larger adapter, bundle the source into a single module before installation. For example, run `bun build ./index.ts --target=bun --format=esm --outfile=./my-agent.mjs`. Keep runtime imports out of the installed file. Use synchronous callbacks and keep all output off standard output so `--json` stays readable.

### Identity and settings

| Field | What Council uses it for |
| --- | --- |
| `id` | Stable address in commands, messages and settings. Start with a lowercase ASCII letter. Use lowercase letters, digits and hyphens, up to 48 characters. |
| `name` | Display name and alternate address. Each agent needs a unique ID and name, including aliases. |
| `color`, `icon` | Use a six-digit hex color. The optional icon is a short text mark or a list of strokes on a 32 × 32 canvas. Council uses the first letter by default. |
| `command` | Optional executable name on `PATH`. Defaults to the ID. Council always starts it without arguments or a shell. |
| `colorHints` | Set to true if your CLI needs colors to distinguish a placeholder from typed text. |
| `models`, `efforts`, `modelEfforts` | Optional model IDs mapped to labels, reasoning levels and per-model level overrides. These require `configure`. Omit them to leave the choice in the agent's terminal. |

### What moves in each direction

Council owns the terminal, working directory, keystrokes, queue, permissions, history, receipt tags and one optional peer round. Adapters only describe interactive terminal behavior. Use the same plain CLI a person runs. Do not start a second process, contact a provider, use an SDK or read private session files.

| Callback | Council supplies | Your adapter returns |
| --- | --- | --- |
| `inspect(view)` | The rendered screen, startup flag, paste mode and cursor information | A prompt state. This is the only required callback. |
| `formatMessage(message)` | The full Council prompt, ID and whether this is a peer follow-up | Optional adaptation of the text. Keep all instructions and the final `[msg=ID]` intact. Council sanitizes control characters and handles paste and Enter. |
| `pasted(before, after)` | Screens just before and after paste | True only for a newly confirmed collapsed paste. When the CLI echoes the message tag, no callback is needed. |
| `replyLine(line)` | One rendered logical line before tag parsing | The same line with CLI decorations removed. Keep Markdown indentation and tags. |
| `folder(text, cwd)` | A folder request and the exact working directory | For a two-choice menu, `selected` is true if trust is highlighted and `acceptFirst` says which option comes first. Return undefined for a wider scope or an ambiguous menu. The user decides. |
| `escape(text)` | A startup choice or hooks notice | Return `"update"` or `"hooks"` only for an exact match where Escape skips without granting access. Council sends Escape at most once per reason. |
| `configure(preferences)` | Model and effort IDs, with empty strings for defaults | A fresh function per switch. Each redraw passes the current view and readiness. Return one input such as `"/model"`, an arrow or Enter. Return undefined to wait and true only after verifying the requested choice. |

A view contains the visible terminal text after cursor movement and styling. The cursor column is zero-based. The current row, text on either side of the cursor and the rows above and below are separate. A CLI may draw a hint using dim or gray cells. Check `dimHint` and `grayHint` together with the actual expected hint. Keep state for an individual switch inside its returned function. One adapter can serve several chats at once.

Return `ready` only for a verified empty editor. Use `blocked` for a draft or unsafe input, `unknown` for a layout that needs manual confirmation, and `busy` while the agent is working. Other states are `login`, `folder`, `approval`, `choice`, `setup` and `hooks`. Council also checks for shared permission and setup prompts. Never turn a permission request into a ready editor.

For a message ending in `[msg=123]`, Council looks for `[ack=123]`, then `[answer=123]` and the Markdown answer, then `[done=123]`. A silent agent sends just the first and last tags. Replies to peers can include `[reply=REF]` before the answer. Council handles these tags for every adapter.

## Verify the adapter

- Test an empty prompt, typed draft, partial redraw, sign-in or permission request, and the next empty prompt after a reply. Include a long paste if the CLI collapses one.
- Check an answer with a code block and a silent acknowledgement. Confirm the original text still appears in the terminal.
- Run `bun test src/agents src/cli/ask.test.ts` in this checkout. The tests use local programs and temporary home directories. [Pi's tests](../src/agents/pi.test.ts) show how to replay terminal rows. The [CLI tests](../src/cli/ask.test.ts) install an independent adapter and check its conversation with Pi.
- For a bundled contribution, add the module to the built-in list in [registry.ts](../src/agents/registry.ts) and include terminal tests. Local installation needs no source changes or rebuild.
