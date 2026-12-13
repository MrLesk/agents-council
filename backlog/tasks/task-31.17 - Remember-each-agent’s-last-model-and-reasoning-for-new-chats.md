---
id: TASK-31.17
title: Remember each agent’s last model and reasoning for new chats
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
  - src/core/history.ts
  - src/core/protocol.ts
  - src/interfaces/chat/ui/components/ModelPicker.tsx
parent_task_id: TASK-31
type: enhancement
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Re-selecting the same model and reasoning for every new chat adds work. Keep settings independent in saved and open chats while using the latest successful choice for that agent in future chats, across projects and restarts.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Each new chat starts with the latest saved pair per agent, including choices made before sending a message. The group still starts empty.
- [x] #2 Older chats keep their own settings. Reopening or using them does not change the defaults. Reject invalid or failed changes, and allow resetting to the agent’s defaults.
- [x] #3 Verify all three agents, restarts, No folder, project changes and terminal launch arguments. Update controls and guidance.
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
1. Persist the last validated setting per agent locally. Seed only newly created chats and keep transcript settings independent. Update the save action and help.
2. Test new and saved chats, older sessions, resets, rejected changes, project switches, and restart across all agents with offline CLIs. Run project and browser checks.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
New chats read a snapshot of the last choice for each agent from projects.json. Settings saved before sending persist. An empty field restores the CLI default. Reopening or using older chats never updates these choices. During upgrade, old transcripts have no change timestamps, so the latest active chat with a supported setting for each agent seeds the initial defaults. Existing transcripts keep their own settings.

Tested all three local CLI argument lists with offline fixtures, per-chat isolation across projects and tabs, resets, restarts, invalid inputs, busy agents and a failed disk write. Checked the UI at 1280, 390 and 320 px in Chromium and WebKit.

All 75 tests passed with 698 assertions. Type checking, formatting, lint, git diff --check and the compiled CLI smoke test passed. Biome still reports two existing broken links in .agent/skills. The tested binary is installed for the next launch. Per Alex’s request the live server and six agent sessions stayed running.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Council remembers model and reasoning choices across projects, including No folder, and keeps each chat independent. Existing chats seed the first defaults. Verified CLI arguments, saved settings and failure paths in the full suite and browser checks. The change takes effect on the next restart.
<!-- SECTION:FINAL_SUMMARY:END -->
