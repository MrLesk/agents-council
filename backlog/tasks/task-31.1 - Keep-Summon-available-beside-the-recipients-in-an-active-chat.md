---
id: TASK-31.1
title: Keep Summon available beside the recipients in an active chat
status: Done
assignee:
  - '@Codex'
created_date: '2026-12-12 14:53'
updated_date: '2026-12-12 14:55'
labels: []
dependencies: []
parent_task_id: TASK-31
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Once the first agent joined a chat, inviting someone else required leaving the message area to find the header shortcut. Users need to bring in another agent as they write a follow-up.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 The message box offers Summon for an empty or partially filled group, and the header shortcut remains available for an active group.
- [x] #2 Both pickers offer only absent agents, hide when all are present and preserve the draft and focus after adding an agent without sending a message or opening a terminal.
- [x] #3 Verify the flow at desktop and phone widths, including sending a follow-up to the updated group, and update the browser guide.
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
Share the existing summon picker between the message box and the header. Show only absent agents, keep selection and sending separate, and size the button to fit beside To on narrow screens. Update help and verify desktop and phone flows using a compiled local test server with offline CLIs. Run type, format and test checks. Alex approved restarting the preview after testing the requested changes.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Passed type checking and format checks. Built the command and exercised both pickers in Chromium with three offline terminal programs at 1344, 390 and 320 px. Verified follow-up recipients and counts, closing and reopening a picker, retained draft text and focus, and no implicit send or terminal navigation. No storage or protocol migration.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
The message box keeps a Summon control beside the recipients. Both shortcuts reuse the same picker and disappear at three participants. The label collapses to a plus at narrow widths. Updated help, README and the browser checklist. Browser and project checks passed with the two existing broken links in .agent/skills. The approved preview restart follows testing of the requested Council prompt changes.
<!-- SECTION:FINAL_SUMMARY:END -->
