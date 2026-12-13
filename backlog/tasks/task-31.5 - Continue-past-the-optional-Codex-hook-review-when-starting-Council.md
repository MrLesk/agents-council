---
id: TASK-31.5
title: Continue past the optional Codex hook review when starting Council
status: Done
assignee:
  - '@Codex'
created_date: '2026-12-12 21:28'
updated_date: '2026-12-12 21:32'
labels: []
dependencies: []
parent_task_id: TASK-31
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
A fresh Codex terminal repeatedly asks users to review new or changed hooks before they can chat. The native CLI offers a way to continue without trusting them. Avoid that extra step in Council while keeping normal permission decisions and previously configured trust intact.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 The known Codex startup review is skipped without trusting new hooks. No manual review step appears in the normal Council flow.
- [x] #2 Other prompts, changed menus, direct input and running sessions stay under user control. Queued work waits for a verified idle prompt and sends once.
- [x] #3 Test the installed CLI and offline edge cases. Update setup guidance and check the compiled browser flow.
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
Use the native Esc skip only on the complete, untouched Codex startup menu that offers continuing without trust. Keep the queue blocked until the next verified prompt. Leave other screens, existing hook trust, CLI settings and permissions alone. Add real terminal fixtures for the expected menu, incomplete and repeated menus, direct input and queued delivery. Check the installed CLI, compiled browser and documentation. Preserve live sessions unless a restart is requested.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Reproduced the optional review in the live terminal. With the new reader, the installed Codex 0.177.3 displayed that menu, received a single Escape and reached ready without user input. An isolated compiled browser run confirmed no hook-review event during desktop summon or a phone-width model restart. The composer draft stayed in place.

Verified all 43 tests, the compiled CLI smoke check, typecheck, formatting, lint and git diff --check. Biome still reports two existing broken links in .agent/skills. Documented behavior in README, docs/council.md and docs/ui-spec.md. After the requested restart, verified six fresh sessions in two groups and both saved turns. The unsent chat was restored under a fresh room ID.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Council recognizes the complete optional Codex hook review during startup and uses the CLI’s skip shortcut once. This leaves new hooks untrusted, preserves existing configuration and releases queued work only at an idle prompt. Changed or repeated menus and direct terminal sessions stay manual. No data migration. The installed CLI test and browser tests confirmed the new behavior. A change to Codex wording can bring the manual review back.
<!-- SECTION:FINAL_SUMMARY:END -->
