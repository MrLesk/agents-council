---
id: TASK-31
title: >-
  Start with an empty chat, keep a local history and deliver messages as agents
  become ready
status: Done
assignee:
  - '@Codex'
created_date: '2026-12-12 14:35'
updated_date: '2026-12-12 14:51'
labels: []
dependencies: []
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
The opening screen should be a conversation with recent chats on the side. Every new chat starts with zero participants. Summoning adds a profile in the header. Keep the text box focused, terminal access secondary, and setup decisions separate from sending. The user explicitly chose local history across restarts. Preserve interactive terminal-only operation and native trust decisions.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 A fresh visit and New chat start with a focused blank message box and no agents. No naming dialog, launch cards, inherited group or automatic new process.
- [x] #2 Recent chats have meaningful titles in activity order. Saved chat messages and participants can be reopened after a server restart. History is local to the project. Deleting a chat removes its saved copy. Unsent drafts, terminal buffers and delivery work are never restored from disk.
- [x] #3 A compact summon action adds persistent participant icons. Icons appear with replies and receipts. Inspecting a profile keeps chat open and terminal access is an explicit secondary action.
- [x] #4 One Send or Enter posts to the chosen group while agents start or wait for input. A ready agent receives it immediately. Queued deliveries are visible, cancellable, ordered and bound to the intended session. Real trust and login screens remain under user control.
- [x] #5 Verify the UI, storage and delivery with terminal tests, desktop and phone browser flows, the compiled command and the required checks. Update the guide.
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
Implement the agreed empty start and local history as one chat lifecycle. Give each new page an empty room, keep reconnects attached, and list recent rooms by last message. Store one private, atomically replaced JSON transcript per chat outside the repository. Persist participant identities but never terminal state or runnable deliveries. Use a per-terminal queue that only writes at a verified empty prompt, and add cancellation, ordered delivery, exit and restart tests. Replace welcome cards and the name form with a focused chat, compact profile menus, and one summon picker. Keep terminal and trust actions separate from sending. Test compiled desktop and mobile flows against local fixtures, document the storage location, and update the one local preview without losing active work.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Saved each conversation under ~/.agents-council/chats/<project hash>/<chat ID>.json. Each file has user-only permissions on macOS and Linux. Older desktop files remain untouched. Existing in-memory chats from older builds cannot be imported. A refresh of a current chat URL reconnects it. The root address always starts blank.

Verified 20 tests with 157 assertions, including per-agent queues, cancellation, stale processes, missing commands, independent tabs, restart, deletion, project isolation, file permissions and exclusion of terminal input. Type checking, formatting, lint, compiled CLI smoke checks and git diff --check passed. Biome still reports two existing broken links in .agent/skills.

Ran Chromium against the compiled binary in an isolated home directory with three interactive offline test programs. Tested Summon, keyboard choice after Enter, cancellation, two permission screens, ordered delivery, recipient selection, terminal access, draft switching, restart, deletion and a targeted follow-up. Checked desktop, 390 px and 320 px layouts. Updated the screenshot, README, development guide, terminal guide and browser checklist.

Replaced the previous empty preview and verified a single server on 127.0.0.1:5123. The fresh browser page had no running agents or test history. No messages were sent to signed-in providers and no real permission prompt was answered.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Council now opens a focused, empty chat. Users can type first or summon participants. The header shows their profiles and keeps terminal actions in a menu. One send creates a copy for each recipient, with a cancellable clock for waiting copies. Local transcript files restore past messages and participants without replaying work or restoring terminal screens. Automated checks and offline browser tests passed. History is plain text. Real CLIs still control sign-in and permission choices, and reply extraction depends on the CLI rendering its text tags.
<!-- SECTION:FINAL_SUMMARY:END -->
