# Development

Use Bun 1.4.5 and Node.js 24 to match CI. Run development commands from the repository root.

```sh
bun install --frozen-lockfile
bun run cli --no-open
```

Open the printed URL. The process serves a production browser bundle even from source. Restart it after editing the UI. The launch folder is available under **Projects**. The sidebar selects a project for new chats. The folder under the chat title changes the working directory for that chat.

## Add a terminal agent

See the [adapter guide](docs/agents.md), [public types](src/agents/adapter.ts) and [example](examples/agent/index.ts). Local files use the same interface as Pi. You can try one with `bun run cli agent add ./my-agent.ts`.

## UI library

Run `bun run ui:catalog` and open `dist/ui-library.html` in a browser to try the controls and sample chat offline. The [component guide](docs/ui-library.md) covers the shared React components, styles and examples.

## Checks

```sh
bun run typecheck
bun run format:check
bun run lint
bun run test
bun run build
node scripts/smoke.mjs
```

The tests run an offline interactive program in real terminals. No installed agent or authenticated account is required. The smoke check runs the compiled CLI from the system temporary directory and verifies its embedded assets and browser access checks. Run `bun run format` to format the code.

For a browser check with test programs on macOS or Linux, create temporary command wrappers in a directory outside the project. Each wrapper should run `bun /absolute/path/to/src/test/agent.ts` with one argument, its agent name (`claude`, `codex`, `agy` or `pi`). Put that directory first on the test process's PATH. Set `HOME` to a separate temporary directory for the test server so its example chats stay separate from your history. Keep that same directory when testing a restart. The test program displays its process ID and working directory. Confirm all test wrappers resolve before sending anything. Use the [browser checklist](docs/ui-spec.md).

## Packaging

The project uses Bun's compiled executable with an embedded HTML entry point. The npm launcher in `scripts/cli.cjs` resolves the package for the host and forwards arguments and shutdown signals. Release tags select the CLI version. CI builds the corresponding host executable for Linux and macOS on x64 and arm64, and Windows on x64.

The release workflow publishes the platform binaries before publishing the root npm package with exact optional dependency versions. It checks installation and attaches standalone binaries to the GitHub release. Update the version through the release workflow.

## Source layout

- `src/cli/index.ts` handles arguments, shell input and output, browser launch and shutdown.
- `src/cli/ask.ts` collects one turn at a time for the shell commands and handles partial results.
- `src/core/council.ts` owns the shared terminal lifecycle, message delivery and bounded peer discussion.
- `src/core/terminal.ts` owns one interactive agent and one server-side terminal emulator.
- `src/agents/registry.ts` validates bundled and local adapters. `src/agents/plugins.ts` installs and loads trusted user files.
- `src/agents/catalog.ts` supplies names, colors and settings to the UI without loading adapter code in the browser.
- Each adapter owns its prompt checks and optional settings menu. `src/agents/menus.ts` shares the keyboard and menu logic.
- `src/core/history.ts` saves the project list, last selection and per-project chat transcripts.
- `src/core/folders.ts` resolves and checks local folders and lists their subfolders for the picker.
- `src/core/markers.ts` formats messages and recognizes replies in the rendered screen.
- `src/core/protocol.ts` defines commands, state and events for the local browser.
- `src/interfaces/chat/server.ts` serves the embedded UI, manages chats and routes WebSocket connections.
- `src/interfaces/chat/ui` contains the React workspace and interactive terminal view.

See [Council internals](docs/council.md) for invariants. The older SDK, desktop and MCP reference material in `docs/` and the design export describe earlier experiments. Backlog project management is separate from the product.
