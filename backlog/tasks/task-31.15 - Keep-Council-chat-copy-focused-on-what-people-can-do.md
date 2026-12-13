---
id: TASK-31.15
title: Keep Council chat copy focused on what people can do
status: Done
assignee:
  - '@codex'
created_date: '2026-12-12 23:28'
updated_date: '2026-12-12 23:38'
labels: []
dependencies: []
modified_files:
  - README.md
  - docs/council.md
  - docs/ui-spec.md
  - src/cli/index.ts
  - src/core/folders.ts
  - src/core/history.ts
  - src/core/protocol.ts
  - src/core/terminal.ts
  - src/interfaces/chat/server.ts
  - src/interfaces/chat/server.test.ts
  - src/interfaces/chat/ui/app.tsx
  - src/interfaces/chat/ui/styles.css
  - src/interfaces/chat/ui/hooks/useCouncil.ts
  - src/interfaces/chat/ui/components/ChatOptions.tsx
  - src/interfaces/chat/ui/components/Composer.tsx
  - src/interfaces/chat/ui/components/Conversation.tsx
  - src/interfaces/chat/ui/components/Conversation.test.tsx
  - src/interfaces/chat/ui/components/Members.tsx
  - src/interfaces/chat/ui/components/ModelPicker.tsx
  - src/interfaces/chat/ui/components/Projects.tsx
  - src/interfaces/chat/ui/components/Sidebar.tsx
  - src/interfaces/chat/ui/components/TerminalView.tsx
parent_task_id: TASK-31
type: enhancement
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Internal details such as session startup, delivery mechanics and server state compete with the chat. The persistent hint after reopening a conversation is especially distracting. Review wording across the browser interface and the messages Council shows to users.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 The message box has no persistent instructions about starting agents or how earlier messages are shared. Unnecessary idle hints and repeated status explanations are removed.
- [x] #2 Review chat actions, receipts, settings, projects, terminal controls, help, exports and visible errors. Use short, clear wording about people, actions or outcomes.
- [x] #3 Keep meaningful privacy, permission, restart, deletion and usage information at the relevant choices. Keep agent output intact.
- [x] #4 Verify the revised copy and layout for new and saved chats, groups, attachments, settings, prompts and errors. Update affected tests and guidance.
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
1. Inventory Council’s browser copy including menus, accessibility labels, dialogs and user-facing errors. Leave agent output and prompts alone.
2. Remove routine captions, start-up notices, duplicate status descriptions and technical details. Keep guidance for addressing the group, file visibility, permissions, usage, data loss and actions that need attention. Match the names of controls in help and documentation.
3. Add regression tests for quiet new and saved chats, receipts, privacy and settings. Check the compiled app on desktop and phone using offline agents, run project checks, and update the local server if no agent work is active.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Reviewed the browser copy, including profile menus, receipts, chat sharing and export, project moves, model changes, access requests, terminal controls, help, accessible names and errors. Kept raw agent input and output unchanged. Updated README and browser checks. No change to saved chat data or agent behavior. No migration needed.

All 69 tests passed with 650 assertions. Type checking, formatting, lint, git diff --check and the compiled CLI, UI and origin smoke checks passed. Biome still reports two broken skill links under .agent/skills.

Verified new, saved, active and directed chats in Chromium and WebKit with offline terminals at 1280, 390 and 320 px. Checked files, receipts, settings, access, sign-in and the terminal. Fixed a 17 px overflow with a shorter Chat button. Checked bad folders, too many files, missing agents and malformed requests. Checked help at eight viewport sizes in each browser.

Restarted the idle server on port 5123. Verified all three saved chats in the live UI with 19 replies and no idle hints or new agent processes.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Removed routine startup, shortcut and terminal captions. Saved and new chats keep the space below the composer clear. Shortened controls and warnings, with privacy and permission guidance at the relevant choices. The compiled build passed 69 tests and browser checks with offline agents. Verified all saved chats after the restart. Existing browser tabs need a refresh.
<!-- SECTION:FINAL_SUMMARY:END -->
