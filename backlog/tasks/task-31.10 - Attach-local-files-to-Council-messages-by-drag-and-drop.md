---
id: TASK-31.10
title: Attach local files to Council messages by drag and drop
status: Done
assignee:
  - '@Codex'
created_date: '2026-12-12 22:39'
updated_date: '2026-12-12 22:49'
labels: []
dependencies: []
parent_task_id: TASK-31
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Let people share files with the agents in a chat without copying paths or pasting file contents. Keep the existing terminal-only delivery and local history.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Dropping one or more files or using a file picker adds them to the current draft. They can be removed before sending.
- [x] #2 A message can include files with or without text. Every participant gets usable local paths while existing addressing and reply rules still apply.
- [x] #3 Sent files are visible in chat, survive reopening the chat and are removed with it. Originals are unchanged.
- [x] #4 Invalid attachments fail clearly without losing the draft or sending a partial message. Cover the flow with tests and update the documentation.
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Acceptance criteria are fully checked and match implemented behavior.
- [x] #2 Implementation plan is recorded in the task and reflects the final approach.
- [x] #3 bun run typecheck passes (when code changed).
- [x] #4 bun run format:check passes (when code changed).
- [x] #5 Relevant validation is run and recorded in task notes (tests, smoke checks, or manual verification).
- [x] #6 Documentation is updated in the same task when user/developer behavior changes (CLI, MCP contract, UI flow,      packaging/release behavior).
- [x] #7 Breaking changes and migration impact are documented in notes/final summary when applicable.
- [x] #8 Final summary is added with what changed, why, validation run, and remaining risks/follow-ups.
- [x] #9 Task status is set to Done only after all DoD items are checked.
<!-- DOD:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Keep selected files in the current browser draft. Show removable file chips, support drops anywhere in the conversation and provide a keyboard-accessible file picker.
2. On Send, transfer the message and file bytes together on the existing local WebSocket. Validate sizes, names, chat and recipients before delivery. Save private copies with the chat and pass absolute paths and names as data through the existing CLI prompts.
3. Display file names and sizes in the conversation, list them in exports, retain chat copies across moves and restarts, and delete them with the chat.
4. Test delivery and failure paths with offline terminals and a separate browser server. Run all project checks and prepare the binary for the next restart without disturbing live sessions.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Added per-chat draft files and a picker, a binary send over the existing local WebSocket and private chat copies. Every participant receives named paths in the human prompt under the existing To and reply rules. A failed write removes the batch before terminal delivery. No provider integrations or automatic approvals were added.

Verified with three offline CLI fixtures, Chromium and isolated local history. Files were only saved on Send. Read-back matched the exact contents, including empty and binary files and duplicate names. A slow file read exposed a chat switching race. Serializing outbound commands fixed it. Retested both successful and failed reads while changing chats.

Validation passed with bun run typecheck, bun run format:check, bun run lint, git diff --check, bun run test (61 passed, 570 assertions) and scripts/smoke.mjs against the compiled CLI. Biome still reports two existing broken links in .agent/skills.

Verified drag-and-drop of actual local files in Chromium on an isolated server. Compared saved bytes with the originals, then deleted the test chat and verified only the copies disappeared. Checked file-only sending, read errors, a 25 MiB batch, excessive count/size, folder rejection, project moves, restart, reply and quote, and widths down to 320px. Three offline terminal fixtures read the files without using signed-in accounts. Updated README, docs/council.md, docs/ui-spec.md and in-app help. No history migration is required. Installed the tested binary for the next restart and verified that the live Council process and all three agent sessions stayed in place.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Users can drop files into a conversation or select them with the paperclip. Sending writes private local copies and passes paths to each participant through its own terminal. Files remain with the chat across restarts and moves. Deleting a chat removes the copies. All 61 tests, project checks, isolated browser checks and the compiled CLI smoke test passed. Existing transcripts still work. Up to 10 files and 25 MiB per message are supported. Each CLI retains its own access permissions. The active server keeps its existing UI until the next restart.
<!-- SECTION:FINAL_SUMMARY:END -->
