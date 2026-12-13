---
id: TASK-27
title: Run Agents Council in the browser with terminal-only agents
status: Done
assignee:
  - '@Codex'
created_date: '2026-12-11 23:58'
updated_date: '2026-12-12 00:18'
labels: []
dependencies: []
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Developers want one local conversation with their own Claude Code, Codex and Antigravity sessions. Keep direct access to every terminal and let the existing tools handle authentication and permissions.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 The local web workspace and individual terminals use the same live sessions.
- [x] #2 Council communicates with agents only through their interactive terminal input and output.
- [x] #3 Build, migration notes and tests cover the new workflow.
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
Implement the agreed local web workspace in three linked tasks. Use one server for the project, a separate terminal per agent in each discussion, and the same running processes for chat and terminal views. Verify the full flow with local test programs and the compiled CLI.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Verified the terminal-only runtime on macOS arm64. Typecheck, format check, lint, 11 tests with 70 assertions, embedded build and CLI smoke passed. A clean dependency install and package wrapper smoke also passed. Two pre-existing broken skill links produce Biome warnings only in this checkout. See README.md and docs/council.md for 0.4 migration, volatile history and receipt limitations.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Replaced the desktop and provider runtime with a local web workspace for three interactive CLIs. Each council keeps its own live terminal processes and chat until shutdown. All local checks and browser tests passed. Real signed-in responses, remote CI and other operating systems remain unverified.
<!-- SECTION:FINAL_SUMMARY:END -->
