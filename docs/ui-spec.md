# Council browser checklist

Use the [development guide](../DEVELOPMENT.md) to start the workspace with offline terminals and an isolated home directory. The browser interface lives in `src/interfaces/chat/ui`.

## Start and send

1. Visit the root URL. Check that the message box has focus, **Recent chats** is visible on the left and there are no profiles or agent processes. Choose **New chat**. It should open immediately, with no inherited agents or naming step.
2. Write a draft and press Enter. Escape should dismiss the recipient picker and keep the draft. Press Enter again, then choose an agent. The choice should send the first message exactly once. Try keyboard navigation as well as clicks.
3. In a separate new chat, write a draft and choose **Summon**. Add one agent, send a message and start a follow-up. Use **+ Summon** beside the recipients to add another agent. Check the same choices appear under **+** in the header. Each picker should list only missing agents, leave the draft unsent and disappear when the group is full. Verify that every profile stays in the header and the draft keeps focus. Check that clicking a profile leaves you in chat with the same recipients. Use **Open terminal** to see a CLI.
4. Send to **Everyone**. Verify your message is on the right, with compact profile receipts. Only reply text creates rows on the left. Check the different colors, blue checks and visible raw tags in each terminal. Use **To** to send to one agent, a pair and everyone again.
5. Select text in a terminal and choose **Quote in Council**. Check the draft and the intended recipients before sending. Switch chats and come back. Check the draft, previous messages and the terminal process ID.
6. Type in the terminal and check that shared input waits for a clear prompt. Check keyboard navigation, scroll, resize and copy. Select text at phone width and check that the quote and **End session** buttons stay visible. Choose **End session** and verify that the confirmation names the agent. Cancel once, then confirm. Only that agent should leave the chat. Summon it again and verify the conversation is intact.

## Terminal adapters

1. Install the [example](../examples/agent/index.ts) in an isolated test home. Give `example` its own offline command wrapper. Start Council. Check the names and icons of all five entries in **Summon**. Only agents with presets should show sliders.
2. Choose **Summon all** and send a message. Check five replies and the peer receipts. Open **To** → **Choose several**, pick three agents and apply. Send again. Verify only the chosen three answer.
3. Restart after removing the example. Confirm the saved replies are readable and only the remaining members can start. Repeat with one command missing from PATH. The picker should identify it and offer the installed group.

## Check the wording

1. Open a new chat, a saved chat after a restart and an active chat. The space below the message box stays empty when idle. Saved profiles show names without startup instructions. Check **How it works** for shortcuts and help with earlier messages.
2. In a group, choose one agent under **To** and type a message. Check the reminder that everyone can see it. Switch to **Everyone** and check the reminder disappears. Attach a file and check that its visibility is clear.
3. Check that the small profile receipts show **Sent** or **Read**. Folder access should name the folder and explain **Accept** and **Refuse**. For other requests, use **View request**. Check that **Open terminal** keeps the agent's text intact and the **Chat** arrow returns to the draft.

## Reply and quote

1. Check that the reply arrow targets the author and shows a link to the original. Select part of a different finished answer and choose **Quote**. Confirm that the passage appears in the draft and the link, recipients and any attachments stay in place.
2. With no active reply, select text across bold words or lines of code. Use **Quote** on a phone and desktop. Verify the author and selected words, including indentation. The draft stays editable and unsent. Check that the other agents are selected in a group and the only agent stays selected in a one-agent chat.
3. Check that clearing the selection, pressing Escape or switching chats hides **Quote**. Selecting across answers, your own text, a preview or a streaming answer should leave it hidden. Check that normal copying and **Copy** on code still work.

## How it works

Open **How it works** from the sidebar with a draft in the message box. At desktop width, check that the first actions and question titles fit on a typical laptop screen. On a narrow phone and a short landscape screen, check that the help text wraps and the close button stays visible while you scroll. Use Tab and Enter to open a question and Space to close it. Close help with Escape and with the close button. Check that the draft stays intact and the project folder picker keeps its own width.

## Check live replies

1. Send to all agents. Pause their output at different points. Above the message box, check that the profiles and names show who is **thinking** and who is **replying** as answer text arrives. Finish or stop each agent and check that its name disappears. Switch chats and back while typing a draft.
2. Send to one agent. Check that observers, silent peer reviews, queued copies and agents waiting for input stay out of the list. At phone width, check the text fits and the message box is usable. With reduced motion enabled, the dots should stay still.
3. Pause an answer after an opening Markdown code fence or blank lines. Check that earlier text remains visible without an empty code panel or **Copy** button. Add indented code and check that exactly one panel appears, even before the closing fence. Copy it and compare the indentation with the terminal.
4. Compare a long answer, a short reply and a long follow-up. At desktop and phone widths, check that only tall answers offer **Collapse** at both ends. Collapse from the top and check the heading stays visible. Collapse from the bottom and check the next reply stays in place. Each folded answer should keep its own preview and **Expand** button.
5. Switch chats and back. Expand a folded answer with the keyboard and check that focus stays on its button. Expand the last reply and check that its opening is visible. A folded answer keeps **Reply**. Expand it to select a passage. Exports include its full text in either state.
6. With the offline `order` fixture, send a question to Claude, Codex and Antigravity. Claude should start streaming first. Codex should finish first, then Antigravity, then Claude. Send another message while Claude is still working. Verify that late answers appear below the new message and receipts remain on the right question. Check the same order after reload, server restart and export.

## Check attachments

1. Drop two files on the empty chat and one on the message box. Remove one, add it again using the paperclip, and check that the draft and files stay unsent. Repeat with a message in an existing chat. Switch chats and back, then reply or quote and check the files remain.
2. With the offline `files` fixture, send files to all agents. Compare the sizes in their answers with the originals. Try an empty file, duplicate names, binary content and a message without text. Try **To** and check every terminal sees the paths while only the selected agent answers.
3. Try a folder, more than 10 files or a total above 25 MB. Delete a selected temporary file before sending. Verify an error appears and the draft stays editable. Switch chats immediately after sending a large file and check it reaches the original chat once.
4. Repeat on a narrow phone screen. Check names and sizes after a refresh, a restart and moving the chat. Export a copy, then delete the test chat and check the attached copies are removed and your original files remain.

## Check projects

Choose **New chat** on desktop and phone. Look for one project button in the main view, above the message box. Write a draft, attach a file and pick a model. Switch projects, add a folder and try **No folder**. Check that the draft, file and model stay in place and focus returns to the message box. Summon an agent and check the button is still above the draft. After sending, check that it moves under the title.

1. Use **+** beside **Projects**, the open shortcut and **Open folder…** above a draft. On Mac, check the picker starts in the project’s parent folder or at home for **No folder**. Cancel once, then open a folder with spaces in its name. Switch chats while a selection is pending and verify the result is ignored. In the browser fallback, try the home and parent buttons, a full path, `~/` and an invalid path. Type a new path and choose **Use folder** before browsing it. With a slow folder lookup, check that the picker closes and typing continues in the draft. A failed choice must leave the current chat intact.
2. Start three agents. In each terminal verify the working directory. Send a message, write a draft and select **No folder** in the sidebar. Verify the fresh chat has its own recent list. Switch back and reopen the first chat. The draft and processes should still be there.
3. Use the folder under the title to move the chat. Cancel once, then confirm. Verify the link, messages and draft stay intact, the live processes change and the old text stays out of the new terminals. Type in one terminal and check that changing projects for this chat is blocked while the draft is pending.
4. Open another chat in **No folder**. Compare the working directories and check that only members of the same chat share one. Restart the server. Check the last project selection, the saved link and the location of the moved chat. Repeat the picker flow at phone width.
5. Run the offline agents with the `folder` fixture. Send a message to everyone and leave it waiting. Confirm the full path and separate **Accept** and **Refuse** buttons for each agent. Refuse one and accept the others. Only accepted sessions should answer, once each. With `changed-folder`, accepting Claude must leave its new permission question unanswered.

## Check session settings and formatting

1. Open **Summon** with a draft in the composer. Change one model and its reasoning level using the sliders. Save the settings and verify the draft stays unsent. Repeat with the first-message picker. With both choices set to **Default**, verify the terminal opens without a command or message. With saved choices, verify the agent finishes `/model` before it receives the first question.
2. Choose a Gemini model with extra high effort and switch to Carbon. Check that the effort resets. Choose Orchestrator and verify the reasoning control is disabled.
3. Switch one ready agent from its profile. Verify the process ID stays the same and your chat draft remains. Verify that a draft in the agent’s own terminal or a pending turn blocks the switch. Try the `model-blocked` fixture and verify the question waits for manual confirmation. Change settings before sending, then start a new chat in another project. Check that each agent has its last saved model and reasoning level and none have joined yet. Reopen an older chat, verify its own choices, then check a new chat still has the latest settings. Repeat after a restart and after choosing **Default**.
4. Use the offline fixture with `trace` to check that tool output stays inside the Codex terminal. Compare wrapped prose, nested lists, tables and code with the original terminal. At phone width, long code should scroll inside the block. Copy it and check indentation.
5. Try a two-column Markdown table with a terminal line break inside a cell and another after `https://` in a link. Check that each finding stays on one row, column labels remain readable at phone width and the link has its full address. Check the same table after reopening the chat and in the text, Markdown and print exports. The same lines inside a code block must stay literal.

## Check shared replies

1. Run the offline programs with the extra argument `discussion`. Choose **Chat options**. Verify that **Discuss together** is selected by default and both options explain when agents see each other’s answers. Choose two agents. Send “hey Claude” to Everyone and verify that both terminals see the greeting, both receipts turn blue and only Claude answers.
2. Use **Reply** on a message. Check the target, original excerpt and draft. Cancel the reply and check that the previous selection and draft return. Reply again and send. Open each terminal to confirm the same audience and address. The other test agent should make one linked comment. The conversation should then stop. Select a preview to return to the original.
3. Switch this chat to **Answer independently**. Verify that a different chat keeps its setting. Check that the next message includes pending peer answers without starting an extra round. Send `stay silent` and expect just the receipts. Verify the setting and links after a server restart.
4. Open an agent terminal at phone width, return to chat and send a message. The prompt should submit even if its beginning scrolls away.
5. In **Discuss together**, send “Hey Codex” to Claude, Codex and Antigravity. Check that the only answer has Claude Code and Antigravity profiles beneath it with blue checks, even though neither posted an answer. Tap a profile to check the explanation. Only the original user message should have all three profiles.
6. In **Answer independently**, send a new question and check its answers have no receipts yet. With the offline agents, send `ignore this` to leave the next prompt unacknowledged. Check that the earlier answers show one gray check per recipient. Choose **Stop waiting** for those deliveries and send `stay silent`. Verify the checks turn blue without another answer. Refresh the chat and restart the test server to verify the receipts remain.

## Check exports

1. Start empty. Open **Chat options** and check export actions appear only after a message is sent. Include a directed question, a reply to a specific agent and a draft. Download **TXT** and **Markdown**. Compare order, author names, reply numbers and code. Check that a silent receipt, pending answer, draft and direct terminal input are absent.
2. With a terminal open, choose **PDF** and save a multi-page chat. Check page breaks, wrapped code and tables. Verify that the terminal, sidebar and chat controls are absent. Return to the chat and check the draft.
3. Choose **Copy chat path** and read the target file. Move the chat to **No folder** and check the path again after restart. Deny clipboard access and check the full path can be copied manually. Repeat at phone width.

## Check mixed readiness

Start the Codex fixture with `hooks`. Verify the agent becomes ready and receives a queued message once without opening a review panel. Run it with `repeat-hooks` and check the second prompt stays visible.

Run the offline test programs with `trust` for Codex and Antigravity and `suggestion` for Claude Code. The `trust` fixture intentionally shows an incomplete menu. Only answer the example prompts in these offline programs.

1. Summon Claude, Codex and Antigravity. Check Claude is ready at its sample input. Open the Codex and Antigravity profile menus and check the labels for project hooks and folder access.
2. Press Enter once in the message box. Claude should reply. Two clocks should remain, with no new text or keystrokes in the other terminals. Open one clock and cancel that delivery.
3. Use the key button to answer each test prompt. The panel should close and return focus to the message box. Only the remaining queued copy should be delivered, once. Repeat with several messages and check order.
4. Send `ignore this` and use **Stop waiting**. Send `pause here`, then another message. Stop the process and start a fresh one. Confirm the interrupted message has no completed reply and the pending copy never reaches the new process.

## Check history

1. Verify the first message becomes the title. Send a follow-up to move an older conversation to the top. Refresh a selected chat and verify the same process is connected. Visit the root in another tab to start empty.
2. Restart Council with a mix of completed, in-progress and waiting messages. Verify saved profiles, completed text, interrupted and unsent receipts. Reopening a chat should start no processes. A targeted follow-up should start the group, show everyone the addressee and leave prior work untouched.
3. Check that direct terminal input, raw screens and unsent drafts are absent from saved files. Start in a different project and check that its history is separate. Delete a chat from **Chat options** and confirm it stays gone after a restart.
4. Repeat on a narrow phone screen. Check **Menu**, recent chat navigation, the participant picker, the setup panel and the send button.
