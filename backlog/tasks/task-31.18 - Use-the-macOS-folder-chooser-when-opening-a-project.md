---
id: TASK-31.18
title: Use the macOS folder chooser when opening a project
status: Done
assignee:
  - '@codex'
created_date: '2026-12-13 10:18'
updated_date: '2026-12-13 10:31'
labels: []
dependencies: []
modified_files:
  - README.md
  - docs/council.md
  - docs/ui-spec.md
  - src/interfaces/chat/server.ts
  - src/interfaces/chat/server.test.ts
  - src/interfaces/chat/ui/components/Sidebar.tsx
  - src/core/folders.ts
  - src/interfaces/chat/ui/app.tsx
  - src/interfaces/chat/ui/components/Projects.tsx
  - src/interfaces/chat/ui/styles.css
parent_task_id: TASK-31
type: enhancement
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
The browser folder tree makes it difficult to find sibling projects. Alex wants the familiar Mac chooser from Council while keeping the localhost and terminal-only design.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Open folder… from the sidebar, chat project menu or keyboard opens the local Mac folder chooser, starting in the current project’s parent when available.
- [x] #2 Choosing a folder uses existing selection, move and permission checks and returns to the chat. Cancellation keeps the project, agents and draft. Keep No folder and the browser fallback when native selection is unavailable.
- [x] #3 Validate successful selection, cancellation, failure, stale results and request checks. Verify browser and native behavior and update help.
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
1. Use a same-origin request to the local server from either project picker or the Open shortcut. Use the system folder chooser on macOS, with a fixed script, the parent directory as its starting point and the existing chooser as fallback.
2. Preserve the existing move, draft, access and busy-session rules. Ignore cancelled or stale selections and prevent duplicate prompts.
3. Exercise the chooser, keyboard shortcut and fallback, update guides, run tests and compiled checks. Leave ongoing work running unless Alex authorizes a restart.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Open folder… uses the Mac folder picker through a fixed script and passes the start folder as an argument. The sidebar shortcut opens a project without moving an existing conversation. The in-chat picker keeps move and permission checks. No folder stays visible below a scrollable project list. No migrations or new dependencies.

Verified native Open and Cancel via a temporary Mac test app using the same picker with an empty folder inside a parent containing spaces, an apostrophe and Unicode. Tested packaged fallback through the real HTTP routes. Checked cancellation, keyboard and sidebar selection, drafts, attachments, late responses and small screens in Chromium and WebKit at 1280, 390 and 320 px. Server tests cover duplicate dialogs, abort, validation, origin, method and fallback.

All 75 tests passed with 698 assertions. Type checking, formatting, lint, git diff --check and the compiled CLI smoke test passed. Biome still reports two existing broken links in .agent/skills. The tested binary is installed for the next launch. Per Alex’s request the live server and six agent sessions stayed running.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
The local Mac chooser opens in the project’s parent folder or at home. Selection returns to the existing chat or sidebar flow, while cancellation leaves the work alone. The browser picker remains available when the system chooser cannot run. Native, browser, server and build checks passed. The change takes effect on the next restart.
<!-- SECTION:FINAL_SUMMARY:END -->
