---
id: TASK-31.13
title: Make How it works easy to read on desktop and phones
status: Done
assignee:
  - '@codex'
created_date: '2026-12-12 23:01'
updated_date: '2026-12-12 23:06'
labels: []
dependencies: []
modified_files:
  - src/interfaces/chat/ui/components/Sidebar.tsx
  - src/interfaces/chat/ui/styles.css
  - docs/ui-spec.md
parent_task_id: TASK-31
type: enhancement
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
The help window is a narrow wall of text. People opening Council need to see how to ask a first question without reading through every setting.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 The help window uses more space on desktop and fits narrow or short screens without horizontal scrolling or a clipped close button.
- [x] #2 Plain language explains how to start a chat, invite agents and choose who answers. Sharing, files, access, read receipts, agent settings and saved chats remain easy to find.
- [x] #3 Verify desktop and mobile layouts, keyboard use and dismissal in a browser. Update the browser checklist.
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
1. In Sidebar, put the first message, inviting agents and choosing who answers first. Use expandable questions for details and match the actual control names.
2. Give only the help dialog a wider responsive layout in styles.css. Keep dismissal accessible while the content scrolls and preserve the native dialog and keyboard controls.
3. Update docs/ui-spec.md and test desktop, phone and short viewports, keyboard navigation, draft preservation and folder picker sizing. Run the required checks and verify the compiled interface.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Replaced nine paragraphs with three common actions and seven expandable questions. Used the same clock, single check and blue double check as the chat. The title and close button remain visible while the answers scroll.

Checked the compiled interface in Chromium and WebKit across eight viewport sizes in each, from 320 × 568 and 568 × 320 to 1440 × 900. On a 1280 × 720 screen the closed topics fit in a 660 × 628 window. At 390 × 844 they fit in 356 × 712. Verified keyboard access, opening each answer, Escape and button dismissal, draft preservation, and the unchanged project picker.

Type and format checks, lint, git diff --check, 64 tests with 622 assertions, and the compiled CLI smoke check passed. After minor spacing and copy edits, repeated the UI tests and browser checks. Biome still warns about two existing broken links in .agent/skills. Restarted the idle server and confirmed all three chats and the new help view. No migration needed.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
The How it works window now opens with three short actions for a first chat. People can expand individual questions about read receipts, sharing, files, folders, permissions, model choices and saved chats. Help uses more room on desktop and keeps the close button visible on smaller screens. The browser checklist now covers both layouts. Verified in two browsers and with the automated suite. The update is live on the local server. Existing tabs need a refresh to get the new interface.
<!-- SECTION:FINAL_SUMMARY:END -->
