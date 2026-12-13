---
id: TASK-31.4
title: Choose a CLI model and reasoning effort for each chat participant
status: Done
assignee:
  - '@Codex'
created_date: '2026-12-12 19:49'
updated_date: '2026-12-12 20:09'
labels: []
dependencies: []
parent_task_id: TASK-31
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Users want a direct way to change the model and reasoning level for Claude Code, Codex and Antigravity. Keep the local terminal-only approach and the one-click summon flow.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Each supported CLI offers model and reasoning choices in Council without adding steps to ordinary summoning.
- [x] #2 Apply selections through the agent’s own terminal or supported session flags. Respect installed choices, default behavior, live drafts, queues and user permissions.
- [x] #3 Verify each agent path, validation, UI and documentation while keeping chats across restarts.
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
Inspect the installed CLI help and native model menus using isolated terminal sessions. Offer per-agent choices in the chat with supported session flags or the native picker, retain CLI defaults and protect drafts and running turns. Validate the matching CLI commands with terminal, protocol and browser tests and document the controls.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Verified launch options against installed CLI help, native pickers and visible session status. Tested the compiled picker with Sonnet, GPT-6.2-Sol, GPT-6.3-Astra, Gemini 4 Hydrogen, Gemini 4 Neon and Orchestrator. Exercised first-send routing, in-chat summoning, profile changes, a terminal draft, queued work, stale IDs, a restart and isolated saved settings. Verified an early Codex editor cannot receive a paste before a hook review. Restarted the local app after cancelling the two old queued copies as requested and checked the three live profiles.

The final run passed all 39 tests, typecheck, formatting, lint, git diff --check, the compiled CLI smoke check and browser checks at 1360×940 and 390×810. Biome still reports the two pre-existing broken skill links. Updated README, internal docs, the browser checklist and in-app help.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
The Summon and first-send menus offer optional model and reasoning presets. Profiles can restart only the selected idle CLI. Validated session flags preserve CLI defaults when left blank. Old chats require no migration. The saved choices are launch settings, and each account and CLI controls availability. Changing a running agent starts fresh context for that agent.
<!-- SECTION:FINAL_SUMMARY:END -->
