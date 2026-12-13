---
id: TASK-27.1
title: Keep independent agent terminals alive across browser reconnects
status: Done
assignee:
  - '@Codex'
created_date: '2026-12-11 23:58'
updated_date: '2026-12-12 00:18'
labels: []
dependencies: []
parent_task_id: TASK-27
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
The user needs to switch and reconnect without closing agents, exposing them to other sites, or directing input to the wrong discussion.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Start, interact with, resize and stop Claude Code, Codex and Antigravity separately in the project directory.
- [x] #2 Disconnecting and reconnecting restores live terminal output without spawning replacements.
- [x] #3 Unauthorized browser requests and invalid targets cannot control terminals.
- [x] #4 Test routing, reconnects, failure handling and cleanup.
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
Use Bun pseudo terminals and a server-side terminal emulator to keep live sessions on browser disconnect. Route input by discussion, agent and instance. Restrict WebSocket access, clean up processes on shutdown and test reconnects and failures.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Implemented server-owned interactive PTYs in the project directory and separate discussion and run IDs. Browser reload restored the same runs, and stopping the compiled test server ended its three fixture processes.

Automated tests cover real PTY input, resize, reconnect with the same process ID, wrong rooms, replacement run IDs, missing commands, shutdown after disconnect and invalid Host and Origin. Chromium displayed the actual installed Claude Code, Codex and Antigravity setup screens in isolated homes. Joining each at setup was rejected. No provider prompts were sent. The old file-based store remains untouched.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
The loopback server owns independent terminals for each council. Reconnect restores the terminal, and run IDs prevent stale writes. PTY and browser tests verified routing, setup, reconnect and cleanup. The browser checks assume a trusted local machine.
<!-- SECTION:FINAL_SUMMARY:END -->
