---
id: TASK-31.20
title: Clarify the control for ending an agent’s terminal session
status: Done
assignee:
  - '@codex'
created_date: '2026-12-13 10:42'
updated_date: '2026-12-13 10:45'
labels: []
dependencies: []
modified_files:
  - src/interfaces/chat/ui/components/TerminalView.tsx
  - src/interfaces/chat/ui/styles.css
  - src/interfaces/chat/ui/components/Conversation.test.tsx
  - README.md
  - docs/ui-spec.md
parent_task_id: TASK-31
type: enhancement
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
The terminal Stop action looks like an unchecked option. Make it clear that this button ends the selected agent’s session, with an explicit confirmation that says what happens to the chat.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 The terminal action reads as a button with a filled stop icon and makes clear that it ends an agent session.
- [x] #2 The confirmation identifies the agent and the effect on work, pending messages and membership. Cancelling leaves the agent running.
- [x] #3 Check keyboard, pointer, narrow and wide layouts, and verify only the selected test session ends. Leave live agents running.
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
1. Replace the checkbox-like icon and generic Stop label with a filled stop symbol and an End session button in the current terminal.
2. Name the agent in the accessible label, tooltip and confirmation. Explain what happens to that agent and the chat. Preserve the existing stop command and keep the review view separate.
3. Check cancel, confirm, keyboard, text selection and rejoining with offline agents at desktop and phone widths. Run project checks and prepare the build for the next restart.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Replaced the empty checkbox-like square with a filled stop icon in a tinted End session button. The tooltip, accessible name and confirmation identify the agent. The existing command still ends only that session. Inline requests retain their close action. No change to storage or permissions.

Verified cancellation, keyboard confirmation, pointer use, quotes, stable toolbar position, retained drafts and restarting only the selected offline agent in Chromium and WebKit at 1080, 390 and 320 px. Also confirmed that ending a busy Codex fixture left both other replies running.

All 80 tests and 718 assertions passed. Type checking, formatting, lint, git diff --check and the compiled smoke checks passed. Biome still reports two existing broken links in .agent/skills. Installed the build for the next launch without interrupting the six live sessions.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
The terminal now has a clear End session button and a confirmation that explains which agent leaves the chat. Checked desktop and mobile layouts, cancellation, confirmation and rejoining. The current server and all agents remain running. The update takes effect at the next restart.
<!-- SECTION:FINAL_SUMMARY:END -->
