---
id: TASK-27.3
title: Ship a local web command in place of the desktop and provider integrations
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
A standalone command should run the workspace without desktop installation or provider-specific integration setup.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 The CLI starts locally with browser opening, port selection, --no-open and clean shutdown.
- [x] #2 Distribution and CI build the web interface into the CLI and drop desktop, MCP and provider SDK dependencies.
- [x] #3 Document launch, usage, limitations and the migration from 0.4.
- [x] #4 Smoke-test the compiled command.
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
Replace desktop and provider entry points with a local web command. Embed the UI, update npm packaging, workflows and usage docs, and exercise the compiled binary and repository checks.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Verified the default browser launch with a local launcher stand-in, --no-open, custom ports, chat alias, invalid options, removal of the old mcp command and signal shutdown. Compiled binary, local npm pack and launcher smoke passed on macOS arm64. actionlint validated both workflows. The migration guide covers unsupported desktop and MCP entry points and the lack of disk history. No packages published and no remote CI run.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
The CLI serves the bundled browser UI and replaces the 0.4 desktop and MCP commands. Removed Electrobun and provider SDK tooling, updated packaging and migration docs, and validated the compiled and packed macOS commands. Linux and Windows builds still need CI.
<!-- SECTION:FINAL_SUMMARY:END -->
