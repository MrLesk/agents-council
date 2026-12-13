# Agents Council

Run Claude Code, Codex and Antigravity together in your browser or from the command line. Ask one question, choose who should answer and compare their replies. In the browser, open any terminal to check progress, handle permissions or work directly with that CLI.

Council runs on your machine. Each agent is a separate interactive process with its own sign-in and settings. The browser and the shared conversation use those same terminals.

![Council conversation with three color-coded replies and profile receipts](.github/council-web.png)

*Example conversation with offline test replies.*

## Run from this checkout

Use Bun 1.4.5 or later. Install the agent CLIs you want to use and make sure their commands work in your shell.

```sh
bun install --frozen-lockfile
bun run cli
```

The server opens [http://127.0.0.1:5123](http://127.0.0.1:5123). Use `bun run cli --no-open --port 5321` to choose another port and open the page yourself.

To build a standalone copy, run `bun run build`. The compiled `dist/council` includes the browser interface. A published installation uses the command `council`. The 0.4 release has the older interface.

## Ask from the command line

Use `dist/council` in place of `council` when running the examples from this checkout. Run it in the project you want the agents to see. Council starts only the agents you name, using their saved model and reasoning settings. The available names are `claude`, `codex` and `antigravity` (also `agy`).

**For one question**, use `ask`. It prints the answers and closes the agents. You can also pipe in a question that spans several lines.

```sh
council ask --to claude,antigravity "Review the latest change. What could break?"
printf 'Review this idea.\nCache by commit ID.' | council ask --to claude,agy --json
```

**For follow-ups**, use `talk`. The same agents stay open and remember earlier turns until you type `/exit`, close the input or press Ctrl+C.

```text
$ council talk --to claude,antigravity
You › What would you test first?
You › /to claude Which of those cases could lose data?
You › Do you both agree on the fix?
You › /exit
```

Everyone sees each question. `/to` addresses one turn to someone in the group. By default, agents can comment on each other's answers once. Add `--independent` to skip this extra round and share answers with your next question. Each message to an agent can count toward your plan.

**For another agent or script**, add `--json`. A caller can start `council talk --to claude,agy --json`, write one question per line and read one JSON result per question before deciding what to ask next. Close the input to finish. Each result includes `ok` and `replies`. Each reply identifies its agent. An empty `text` means the agent finished silently. Check `error` for problems. A failed question ends the conversation with a nonzero exit code and keeps any completed answers in the result.

Both commands wait up to 300 seconds per question. Change this with `--timeout 60` for a one-minute limit. If a CLI needs sign-in or folder access, open it in the same folder and review the prompt before retrying. Council never grants access for you.

**Saving is optional.** Add `--save` to either command to keep a local transcript on exit. Council prints the path to standard error. Open that project the next time you start the web workspace to find the chat in **Recent chats**. An already-running web server loads saved chats on restart. A saved transcript lets you read earlier replies. The agents start fresh after the command exits. Each agent CLI may keep its own history even when you omit `--save`.

## Choose a project

The first time you open Council, it uses the folder where you started it. After that, Council remembers your last choice, including **No folder**.

- In a new chat, the button above the message box shows the current project. Pick a recent project, **Open folder…** or **No folder**.
- Use **+** beside **Projects** or press **⌘O** on Mac (**Ctrl+O** on other keyboards) to open a project. On Mac, the system folder picker starts one level above the current project, or in your home folder if there’s no project. Choose a folder and click **Open**. Cancel to leave the chat as it is.
- If the system picker is unavailable, browse in Council or paste a path and choose **Use folder**. Paths starting with `~/` also work.
- Select a project in the sidebar for a new chat and that project’s recent chats. Other chats and their terminals keep running. Selecting a project while writing your first draft in an empty chat keeps the draft.
- After the first message, select the folder under the chat title to move **this chat**. The conversation, draft, link, models and participants stay together. Files stay in place. If agents are running, finish pending work and clear terminal input first. Confirm the move to start fresh sessions for those agents. Use Reply or Quote to give them earlier context.
- Choose **No folder** to start without a project. Council gives the chat its own working directory under `~/.agents-council/chats/scratch/<chat-id>/`. All agents in the chat use that directory. Open the project menu to see the path. Council keeps files created there, even if you move or delete the chat.

The working directory is where the agents start. Each CLI still controls its own file access and can ask you to trust a new folder, including in **No folder**. Check the path above the message box. Choose **Accept** or **Refuse** for each agent. Accept allows the agent to read, edit and run files there. Refuse closes its session and cancels its waiting copies. Council passes your choice to that CLI. If Council cannot verify the prompt, open it in the terminal.

If a saved project becomes unavailable, you can still read its chats or move one to another folder.

## Start a conversation

1. Open Council or choose **New chat**. The box is ready for typing. Each new chat starts empty.
2. Choose **Summon** for one agent or **Summon all three**. You can also write first and press Enter. In an empty chat, choosing a recipient then sends that message.
3. The profiles at the top show who is in the chat. Use **+ Summon** beside the recipients or **+** in the header to add someone as you write. Use **To** to ask everyone, one agent or a pair. Everyone in the chat can still see the message and any files.
4. Press Enter to send, or Shift+Enter for a new line. A clock means a message is waiting. Select it to **Cancel delivery** for that agent.
5. For folder access, choose **Accept** or **Refuse** above the message box. For sign-in or other requests, use the key at the top or choose **View request** in the agent’s profile. Once the agent is ready, your message goes through automatically.

Your messages appear on the right. Replies appear on the left in each agent’s color. A gray check below a message means sent. Two blue checks mean read. Select an amber alert to see what happened.

The small profiles under an **agent’s reply** show which other agents received or read it. Checks appear when a reply is shared. In **Answer independently**, this can happen with your next message.

Above the message box, **thinking** means the agent has received your message and Council is waiting for answer text. **Replying** means the answer is appearing in chat. Agents leave the list as they finish. Agents who are only reading a directed message or waiting for permission stay off the list.

Answers appear in the order agents finish. Live previews stay below finished messages. If you ask a second question while an agent is still working, its answer appears after that question when it finishes. Receipts stay with the message you sent. Older chats without finish times keep their saved order.

Agent replies show formatted paragraphs, lists, tables and code. A code block appears as soon as it contains code. Use **Copy** to copy it with its indentation. To see the commands, progress and original text, choose **Open terminal** in the agent’s profile.

Choose **Chat** to return while the agent keeps working. **End session** stops that agent, cancels its pending messages and removes it from the chat. The conversation stays saved. You can summon the agent again.

Choose **Collapse** at the top or bottom of a long answer to leave just its opening line. **Expand** brings it back. Council remembers which answers you collapsed while you switch chats in the same page. Exports still include the full answer.

To share context with a new agent, select part of a finished answer and choose **Quote**. In a terminal, select text and choose **Quote in Council**. Check the recipients before sending. Agents in the same chat start in the same directory and can change the same files.

## Attach files

Drop files anywhere in the conversation or use the paperclip beside Send. Check the names and sizes above your draft. Select **×** to remove a file. You can send up to 10 files per message, 25 MB combined, with or without a question. Choose individual files from a folder.

Council waits until you send before saving local copies. **All agents in the chat get the same paths**, even if you address one agent with **To**. Each CLI decides which files it can read and may ask for permission. Share only files you want the group to see.

The copies stay in `~/.agents-council/chats/files-<chat-id>/` when you move a chat or restart Council. Deleting the chat removes these copies and leaves your originals alone. TXT, Markdown and PDF exports list the file names and sizes. The saved JSON transcript also includes the local paths.

## Choose a model and reasoning level

Open **Summon** and select the sliders beside an agent. Pick **Model** and **Reasoning**, then **Save settings**. You can do this before you send your first message. **Default** uses the agent’s own setting.

Each chat keeps its own choices. New chats start empty and use the last model and reasoning level you saved for each agent, across all projects and **No folder**. Reopening an older chat leaves those defaults alone.

To change an agent already in the chat, select its profile at the top. Applying a change to a running agent starts a fresh session for that agent. The chat, your message draft and the other agents stay in place. Finish any work or direct terminal input first. To keep the current process, you can also use the CLI’s own `/model` menu in **Open terminal**. The profile shows Council’s launch choices. Changes made inside a terminal follow that CLI’s own rules.

The choices are presets for the supported CLIs. Availability depends on your installed version and account. Some models manage reasoning themselves.

| Profile | Local command |
| --- | --- |
| Claude Code | `claude` |
| Codex | `codex --no-alt-screen` |
| Antigravity | `agy` |

## Who can read and reply

**Every member of the chat sees what you send.** The **To** menu chooses who should answer. For example, if you address Codex, Claude Code and Antigravity see that the question is for Codex and are asked to acknowledge it quietly. A simple greeting like “hey Claude” also selects the named agent. Use a separate chat for a separate audience.

Use **Reply** on an agent message to address its author and link your answer to that message. Your draft stays in place. Select the preview to jump to the original.

To discuss a specific passage, select the words and choose **Quote** next to the selection. Council adds the author's name and the selected text to your draft. You can edit it before sending. In a group, the other agents are asked to answer by default. If you're already replying to a message, the reply and your choice of who should answer stay in place. In a chat with one agent, that agent stays selected.

Open **Chat options** (•••) and choose how agents should reply in this chat.

- **Discuss together** is the default. Agents see each other’s answers right away. Each can reply once more to add something useful or correct an answer. Council includes those responses and any late answers with your next message.
- **Answer independently** lets agents see each other’s answers when you send your next message. It starts no extra round.

Each terminal prompt can count toward your account usage, including a silent acknowledgement. Only completed Council replies are shared automatically. Long context is shortened. Newly summoned agents start with the next message. Reply to or quote a previous post to bring it into their conversation.

## Export a chat or give another agent its path

After you send the first message, open **Chat options** (•••). Exports include your sent messages and completed replies in chat order. They keep the names, who you addressed, and which message each reply refers to. Drafts and private terminal activity stay out.

- **TXT** downloads plain text. **Markdown** downloads a `.md` file with formatting and code blocks.
- **PDF** opens the browser’s print dialog. Choose **Save as PDF**. On macOS you can also use the **PDF** menu in the system print dialog.
- **Copy chat path** copies the full path of the saved JSON file. Paste it into a chat with another agent that has permission to read files on this computer. The file updates as the conversation continues. Moving the chat changes the path. Deleting the chat removes the file. If the browser blocks clipboard access, select the path that appears and copy it manually.

## Recent chats

The sidebar lists conversations for this project, most recent first. Council uses the first message as the title. Choose an entry to reopen it. While the server runs, switching chats or refreshing the page keeps the same terminals.

Council saves project paths, the last selected project and each agent’s defaults in `~/.agents-council/chats/projects.json`. Each conversation is a **plain-text JSON file** in `~/.agents-council/chats/<project-hash>/` or `~/.agents-council/chats/no-folder/`. The project path determines the hash. Add a folder used in an earlier version to see its existing chats. Files include the title, messages, completed replies, timestamps, receipts, participants, reply links, model and reasoning choices and the sharing setting. **Chat options → Delete chat** removes the transcript and stops its terminals.

Ctrl+C stops the server and its terminals. On restart, a saved chat restores the conversation and profiles. A new message starts fresh CLIs for the group. Opening one terminal starts only that agent. Council never replays old work. Waiting copies are cancelled. Unfinished replies are marked interrupted. Council leaves drafts and terminal screens out of the saved history.

## How it works

Council starts the installed interactive CLIs in pseudo-terminals. A pseudo-terminal gives a program a normal keyboard and screen even when the program runs inside another app. Council sends text and reads the rendered screen. It has no provider connection, API key field, agent SDK, app-server client or MCP interface.

Council adds a short instruction to each shared message. If the message has `[msg=123]`, the agent writes `[ack=123]` to acknowledge it. When it has an answer, it puts `[answer=123]` before the final text. It ends with `[done=123]` even when staying silent. The terminal keeps those tags visible. The shared view turns them into a receipt and a reply. This is a text convention. A check confirms the tag appeared. It cannot prove understanding or successful work.

- **Setup** — A green dot means ready. Claude Code can show a sample message starting with `Try` while it waits for input. You can send your message directly. Codex hooks are scripts that can run automatically. Council skips the known **Hooks need review** startup screen with Esc. New or changed hooks stay untrusted. To approve hooks, review them in Codex directly. Other prompts, including sign-in and folder access, still wait for you. Use **Confirm ready** only when the agent is ready and its message box is empty.
- **Missing reply** — Select the agent profile below your message, then **Open terminal**. Check for permission requests, sign-in or a message still waiting for Enter. Some CLI layouts, long replies and redraws can hide tags. **Stop waiting** ends the wait for that reply. The agent keeps running.
- **Direct typing** — Typing in a terminal pauses shared input until Council recognizes an empty prompt again. Direct terminal input stays in that terminal unless you quote it.
- **Privacy** — Saved conversations can contain project details and sensitive text. Keep your local files private. Each CLI retains its own network access, account settings, history and permissions. Use a trusted machine and project. Keep the local port private. Anyone able to control this local server can operate the terminals.

## Migrating from 0.4

The default command opens the local web workspace. `council chat` remains an alias. `--port` and `--no-open` work on both forms. The desktop launcher, `council mcp` and provider summon settings have been removed. Remove any old `council mcp` entries in your agent configuration. The web version writes to a separate `~/.agents-council/chats/` folder. It leaves earlier desktop files in place. Old discussions and provider settings are not imported.

See the [development guide](DEVELOPMENT.md) and [terminal protocol](docs/council.md).
