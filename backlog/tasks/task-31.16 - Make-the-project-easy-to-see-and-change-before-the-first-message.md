---
id: TASK-31.16
title: Make the project easy to see and change before the first message
status: Done
assignee:
  - '@codex'
created_date: '2026-12-13 10:08'
updated_date: '2026-12-13 10:15'
labels: []
dependencies: []
modified_files:
  - README.md
  - docs/ui-spec.md
  - src/interfaces/chat/ui/app.tsx
  - src/interfaces/chat/ui/app.test.tsx
  - src/interfaces/chat/ui/styles.css
  - src/interfaces/chat/ui/components/Conversation.tsx
  - src/interfaces/chat/ui/components/Popover.tsx
  - src/interfaces/chat/ui/components/Projects.tsx
  - src/interfaces/chat/ui/components/Sidebar.tsx
parent_task_id: TASK-31
type: enhancement
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
From New chat, attention goes straight to the message box. A small project name under the page title is easy to miss and can lead to starting work in the wrong folder. Keep the remembered choice and immediate typing.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Before sending, the active project or No folder is clear and selectable next to the first message on desktop and phone, without extra steps or duplicate controls.
- [x] #2 The same picker lets people choose another project, add a folder, or choose No folder. Drafts, attachments, model choices and existing access checks are preserved.
- [x] #3 After the first message, project selection is still available in the header. Check the actual directory used by agents, keyboard navigation and small screens.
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
1. Reuse the chat project picker between the question and the message box while the chat is empty. Keep the header picker for ongoing chats, terminal and request views. Keep auto-focus and all existing folder rules.
2. Style the selected folder and No folder as an obvious button without another instruction. Check long names and narrow screens. Update help, documentation and tests.
3. Run project checks and verify with the compiled app in Chromium and WebKit, using temporary projects and offline agents. Apply to the local server if idle.

Alex requested an immediate restart and reopening the same agents. Capture the selected project, sharing mode and model preferences. Apply the tested build and verify all three agents in the restored chat.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Reused the project button and menu. The centered button stays above the draft until the first message, including after summoning. The picker remains in the header for message history, terminal and request views. The sidebar, remembered choice and folder protections are unchanged.

The app test covers the new layout with a folder, No folder, an agent present and a sent message. All 70 tests passed with 660 assertions. Type checking, formatting, lint, diff and compiled smoke checks passed. Biome still reports two existing broken links in .agent/skills.

Verified the compiled build in Chromium and WebKit at 1280, 390 and 320 px. Tested keyboard access, long names, reselecting the current folder, switching, adding, No folder after reload, changing while agents are open, cancelling the restart, returning from a terminal and the first send. Checked the draft, attached file, model preference and working directories using offline agents.

Restarted the local server with Alex’s approval. The previous unsaved group was empty. Verified the new group link, the same project and model choices, all three live agents ready in the selected directory, all saved chats present and no pending deliveries. Sent no live test prompts.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
The active folder is now a button centered above the first message. It moves to the chat header after sending. No extra confirmation or data migration is needed. Automated checks and desktop and phone browser flows passed. Applied the tested build and reopened the empty group with fresh sessions at a new chat link.
<!-- SECTION:FINAL_SUMMARY:END -->
