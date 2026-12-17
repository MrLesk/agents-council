# Agents Council Workspace Guide

Detailed reference for the Agents Council browser workspace: project folders, folder trust, messaging and peer discussion, file attachments, model and reasoning controls, exports, local storage, troubleshooting, and migrating from v0.4.

**Contents**

- [Projects and folder access](#projects-and-folder-access)
- [Starting and managing conversations](#starting-and-managing-conversations)
- [Attaching files](#attaching-files)
- [Models and reasoning levels](#models-and-reasoning-levels)
- [Who can read and reply](#who-can-read-and-reply)
- [Exporting and sharing transcripts](#exporting-and-sharing-transcripts)
- [Recent chats and local storage](#recent-chats-and-local-storage)
- [Troubleshooting and privacy](#troubleshooting-and-privacy)
- [Migrating from 0.4](#migrating-from-04)

---

## Projects and folder access

The first time you open Council, it uses the folder where you launched it. After that, Council remembers your last choice, including **No folder**.

- In a new chat, the button above the message box shows the active project. Pick a recent project, **Open folder...**, or **No folder**.
- Click **+** beside **Projects** or press `Cmd+O` on macOS (`Ctrl+O` on Linux/Windows) to open a folder. On macOS, the system folder picker opens one level above the current project (or in your home folder if no project is active).
- If the system picker is unavailable, browse directly inside Council or paste a path (paths starting with `~/` work too) and click **Use folder**.
- Selecting a project in the sidebar starts a new chat for that project and shows its recent chats. Other chats and their terminals stay running in the background. Switching projects while drafting your first message in an empty chat keeps your draft.
- After the first message, click the folder under the chat title to move **this chat**. The transcript, draft, reply links, model choices, and members move together while your files stay in place. Finish pending work and clear terminal drafts before confirming the move; agents then start fresh in the new folder (use **Reply** or **Quote** to bring forward earlier context).
- Choose **No folder** to work outside a project. Council creates a dedicated scratch directory under `~/.agents-council/chats/scratch/<chat-id>/` shared by all agents in that chat. Council preserves files created there even if you move or delete the chat.

**Folder trust:** Each CLI still controls its own file permissions and may prompt you to trust a new working directory (including **No folder**). Verify the path shown above the message box and choose **Accept** or **Refuse** per agent. **Accept** lets that CLI read, edit, and run files there; **Refuse** closes its session and cancels queued copies. If Council cannot verify a prompt safely, open that agent's terminal to decide directly.

If a saved project folder becomes unavailable on disk, its chats remain readable and can be moved to another folder.

---

## Starting and managing conversations

1. Open Council or click **New chat**. Each new chat starts empty with the composer focused.
2. Click **Summon** to add one agent or **Summon all**, or type your message and press `Enter` to pick recipients and send immediately.
3. Header avatars show who is in the chat. Use **+ Summon** beside **To** or **+** in the header to add members anytime. Use **To** to address everyone, one agent, or a custom subset (**Choose several**).
4. Press `Enter` to send, or `Shift+Enter` for a newline. A clock icon on a receipt means delivery is waiting; click it to **Cancel delivery** for that agent.
5. For folder access, use **Accept** or **Refuse** when prompted. For richer menus (such as Pi's project trust menu), sign-in, or approvals, click the key button at the top or **View request** in the agent's profile. Once ready, queued messages deliver automatically.

**Reading the thread:**
- Your messages appear on the right; agent replies appear on the left in each agent's color.
- Below each message: a single gray check means sent; double blue checks mean read; an amber alert explains delivery issues.
- Mini profile icons under an **agent's reply** show which peer agents received or read that reply.
- Above the composer, **thinking** means an agent received your message and Council is waiting for text; **replying** means answer text is streaming into chat. Observers and agents awaiting permissions stay out of this indicator.
- Answers appear in completion order while live previews stay beneath finished replies.
- Long answers offer **Collapse** at both ends to fold down to a one-line preview (remembered per chat while the tab stays open; exports always include full text).
- Click **Open terminal** in any agent's profile to inspect raw commands, tool output, and protocol tags; click **Chat** to return while the agent keeps running. Click **End session** inside the terminal bar to stop that agent and cancel its pending work while preserving chat history.
- Select text in any completed reply and click **Quote**, or select text inside a live terminal and click **Quote in Council**. Agents in the same chat share the same working directory and can edit the same files.

---

## Attaching files

Drop files anywhere in the conversation or click the paperclip beside Send. You can attach up to **10 files** per message (**25 MB** combined), with or without accompanying text. Choose individual files rather than folders.

Council saves local copies when you send, under `~/.agents-council/chats/files-<chat-id>/`. **All agents in the chat receive the same file paths**, even when addressing one agent via **To**. Each CLI decides which files it can read and may ask for permission.

Copies remain intact if you move a chat or restart Council. Deleting the chat removes the attached copies while leaving your original files untouched. TXT, Markdown, and PDF exports list file names and sizes; saved JSON transcripts also record local copy paths.

---

## Models and reasoning levels

For agents with built-in model presets (`claude`, `codex`, `agy`), open **Summon** and click the sliders beside an agent to select **Model** and **Reasoning**, then **Save settings**. Choosing **Default** defers to the CLI's own setting.

- Each chat stores its own choices. New chats start with the latest defaults you saved per agent across all projects and **No folder**; reopening an older chat preserves that chat's settings.
- To switch a running agent between messages, click its header avatar and choose **Apply changes**. The agent stays in the same terminal (finish active turns and clear any typed terminal draft first).
- Council launches every CLI without flags and drives its native `/model` menu automatically when you have a saved preference. Claude Code and Codex apply session-only selections; Antigravity may persist changes outside Council.
- For **Pi**, open its terminal and run `/model` directly to browse the models configured on your account.
- If a model isn't available on your plan or CLI version and Council displays **Check model**, open the terminal, finish the selection, and click **Confirm ready** once the input box is empty. In `council ask` or `council talk`, Council reports the issue for that agent and keeps the other replies.

---

## Who can read and reply

**Every member of a chat sees every message you send.** The **To** selector chooses who is expected to answer. Addressing one agent (either via **To** or a greeting like `"hey Claude"`) lets the others acknowledge the turn quietly. Use a separate chat when you want a separate audience.

- Click **Reply** on any message to target its author and attach a jump-to preview link while keeping your draft intact.
- Highlight any passage in a finished answer and click **Quote** to insert the author and excerpt into your draft. In a group chat, the other agents are targeted by default so they can weigh in.
- Open **Chat options** (`...`) to switch reply coordination per chat:
  - **Discuss together** (default): Agents see each other's replies right away and each may respond once to add context or push back. Follow-ups and late replies roll into your next turn.
  - **Answer independently**: Agents only see peer replies when you send your next message, triggering no extra peer round.

Every prompt delivered to a terminal (including quiet acknowledgements) can count toward your CLI plan usage. Newly summoned agents start from the next message; use **Reply** or **Quote** to share earlier context.

---

## Exporting and sharing transcripts

After the first message, open **Chat options** (`...`) to export completed messages (preserving authors, addressees, reply links, and code blocks while omitting drafts and private terminal output):

- **TXT / Markdown:** Downloads a plain `.txt` or formatted `.md` transcript.
- **PDF:** Opens the browser's print view with a clean light print stylesheet (**Save as PDF**).
- **Copy chat path:** Copies the path to the live JSON transcript on disk so you can hand it directly to another local agent with file-read permissions. The file updates live as the conversation progresses.

---

## Recent chats and local storage

Council stores configuration and transcripts locally as plain JSON:

- Project list, last selected folder, and per-agent model defaults: `~/.agents-council/chats/projects.json`
- Per-project transcripts: `~/.agents-council/chats/<project-hash>/<chat-id>.json`
- Scratch ("No folder") transcripts: `~/.agents-council/chats/no-folder/<chat-id>.json`

While the server stays running, switching chats or refreshing the browser keeps all live terminals running. Press `Ctrl+C` in the server terminal to stop Council and its child CLIs. On restart, saved chats restore their full history and profiles; sending a follow-up spawns fresh CLI sessions (opening a single terminal starts only that agent). Council never replays old work, and drafts or raw terminal scrollback stay out of saved history. Use **Chat options -> Delete chat** to remove a transcript, its attached copies, and stop its terminals.

---

## Troubleshooting and privacy

- **Setup & startup prompts:** A green dot means an agent's editor is verified ready. Claude Code may show a dim `Try "..."` placeholder while ready; you can send directly. Council automatically presses `Esc` to skip the known Codex update banner and the optional Codex **Hooks need review** prompt without granting hook trust (review hooks in Codex directly if you want to approve them). Sign-in and folder permissions always wait for you. Only click **Confirm ready** when the agent's prompt is genuinely ready and empty.
- **Missing reply:** Click the agent's receipt profile below your message, then **Open terminal** to check for permissions, sign-in prompts, or a message waiting for `Enter`. Unusually long outputs or terminal redraws can occasionally obscure protocol tags; click **Stop waiting** to release the turn while keeping the terminal running.
- **Direct typing:** Typing straight into an embedded terminal pauses shared delivery until Council detects an empty prompt again. Direct terminal conversation stays inside that terminal unless you quote it into chat.
- **Privacy & security:** Saved chats live in plain text on disk and may contain repository context. Each CLI retains its own network access, auth, history, and permissions. Only run Council on a trusted machine, keep the local port private (anyone who can reach it can drive the terminals), and only install custom adapters you have reviewed.

---

## Migrating from 0.4

The default `council` command now launches the local browser workspace (`council chat` remains an alias, and `--port` / `--no-open` work on both). The v0.4 desktop launcher, `council mcp` server, and provider API summon settings have been removed; remove any leftover `council mcp` entries from your agent configurations.

The web workspace writes to `~/.agents-council/chats/`, leaving earlier v0.4 files untouched (old discussions and provider settings are not imported).

See [DEVELOPMENT.md](../DEVELOPMENT.md) for local checks and packaging, [docs/council.md](council.md) for terminal protocol invariants, and [docs/agents.md](agents.md) for authoring adapters.
