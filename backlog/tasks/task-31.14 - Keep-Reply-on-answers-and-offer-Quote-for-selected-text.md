---
id: TASK-31.14
title: Keep Reply on answers and offer Quote for selected text
status: Done
assignee:
  - '@codex'
created_date: '2026-12-12 23:13'
updated_date: '2026-12-12 23:18'
labels: []
dependencies: []
modified_files:
  - src/interfaces/chat/ui/components/Conversation.tsx
  - src/interfaces/chat/ui/components/Conversation.test.tsx
  - src/interfaces/chat/ui/components/Composer.tsx
  - src/interfaces/chat/ui/app.tsx
  - src/interfaces/chat/ui/styles.css
  - src/interfaces/chat/ui/components/Sidebar.tsx
  - README.md
  - docs/ui-spec.md
  - docs/council.md
parent_task_id: TASK-31
type: enhancement
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
The two buttons on every agent message look like competing ways to reply. People want an obvious way to follow up with the author and an easy way to discuss a specific passage with the other agents.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Reply remains visible on finished answers, including folded answers. A whole-answer quote button no longer competes with it.
- [x] #2 Selecting a passage within one finished answer offers Quote near the selection. Clearing the selection or selecting other content leaves no action. The button works at desktop and phone widths.
- [x] #3 Quote appends only the selected passage with the correct author to an editable draft and leaves attachments in place. The other agents remain the default audience. It never sends on selection or click.
- [x] #4 Verify the interactions, including reply targeting, keyboard dismissal, long answers and switching chats. Update user help and tests.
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
1. Keep the existing Reply action and remove the permanent Quote action from each byline. Offer one Quote control beside a text selection inside a single expanded, completed answer. Scope it to the active chat and dismiss it when the selection is lost or the user presses Escape.
2. Reuse the same draft formatting and author selection as terminal quotes. Keep attachments, do not send automatically, and keep regular copying and code controls working.
3. Update help, docs, browser checklist and automated checks. Test selected text, author and recipients, existing drafts, dismissal, switching chats, keyboard, mobile and long replies with offline browser fixtures. Verify the compiled app and project checks.

Exercise the quoted draft with one and several agents. Preserve an existing Reply and its audience. Keep the quote button clear of the selection controls on touch screens.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
The browser check confirmed that the shared quote action excluded the only member in a one-agent chat and left Send disabled. Keep the sole agent selected when there is no one else to answer. In groups, keep the other agents as the default. Keep an existing linked reply and its chosen audience when adding an excerpt.

Selected text is read from the rendered answer. A single control follows the selection in the chat. Checked the compiled build with Chromium and WebKit at 1280, 390 and 320 pixels. Covered mouse selection, touch activation, Escape, scrolling, switching chats, formatted text, code indentation and Copy, mixed selections, attachments, active reply targeting and one-agent drafts. Phone checks used browser emulation.

Verified against three local offline terminals that streaming text offers no Quote, the selection changes only the draft, Send submits one copy of the excerpt to the shared chat with the other agents addressed, and Reply targets its author. Live Council had no sessions or pending replies before restart. Verified all three chats restored and the new action appeared and dismissed in a saved chat.

All 66 tests and 633 assertions passed. Type checking, formatting, lint, git diff --check and the compiled CLI smoke check passed. Biome still reports two existing broken links in .agent/skills. No storage or protocol changes.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Reply stays on finished answers. Selecting a passage shows Quote beside the text and adds just that passage and its author to the editable draft. The draft keeps attachments, linked replies and their recipients. Group quotes default to the other agents. One-agent chats keep the sole member selected. Updated the help window, docs and tests. Verified both browsers, three offline terminal flows, the full suite and the live interface. Phone checks used emulation.
<!-- SECTION:FINAL_SUMMARY:END -->
