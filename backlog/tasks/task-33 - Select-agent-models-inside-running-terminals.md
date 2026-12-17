---
id: TASK-33
title: Select agent models inside running terminals
status: Done
assignee:
  - '@codex'
created_date: '2026-12-14 07:15'
updated_date: '2026-12-14 07:33'
labels: []
dependencies: []
modified_files:
  - DEVELOPMENT.md
  - README.md
  - docs/council.md
  - docs/ui-spec.md
  - scripts/smoke.mjs
  - src/cli/ask.test.ts
  - src/cli/ask.ts
  - src/cli/index.ts
  - src/core/council.ts
  - src/core/markers.test.ts
  - src/core/markers.ts
  - src/core/model-switch.test.ts
  - src/core/model-switch.ts
  - src/core/protocol.ts
  - src/core/terminal.ts
  - src/interfaces/chat/server.test.ts
  - src/interfaces/chat/server.ts
  - src/interfaces/chat/ui/components/Members.tsx
  - src/interfaces/chat/ui/components/ModelPicker.tsx
  - src/interfaces/chat/ui/components/Sidebar.tsx
  - src/interfaces/chat/ui/components/TerminalView.tsx
  - src/test/agent.ts
  - src/test/model-menu.ts
type: enhancement
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Council should start each installed CLI the same way a person starts it in a shell, then use the interactive controls. People should be able to change a model or reasoning level while keeping the conversation with that agent. The browser and shell commands both use the same terminals.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Council starts agy, claude and codex without startup arguments or a prompt, in the chosen working directory.
- [x] #2 A saved model or effort is applied through the native interface after startup and before a queued question. An empty choice uses the CLI default.
- [x] #3 An idle running agent can change supported settings while retaining its terminal. Busy agents and stale requests remain protected.
- [x] #4 Unrecognized prompts, permissions and unavailable choices never receive blind confirmations or the queued question. The user can see what to do next.
- [x] #5 Verify the flows using interactive fixtures and the installed CLI screens, and update the guidance for both interfaces.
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
1. Launch the native executables alone. Keep working directories, installed sign-in, permission handling, and visible terminal parsing in the existing shared AgentTerminal path.
2. On the first verified empty prompt, use /model and match each menu, highlighted row, effort and confirmation. Prefer session-only choices where offered. Wait for the next ready prompt before any queued text. Handle alternate screen redraws for plain Codex.
3. Reuse this flow on idle profile changes with no process replacement. Preserve saved choices and provide clear manual recovery when a selection cannot be verified. Leave empty choices under CLI control.
4. Update the offline terminal fixtures, tests and docs. Verify the installed menus without model requests, plus the browser, shell, build and required checks.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Observed installed Claude Code, Codex and Antigravity through the PTY emulator. Claude and Codex offer session-only choices. Codex has nested advanced effort controls. Antigravity has an effort slider and planner controls. During menu inspection, a Codex selection changed the default effort to Persistent. It was restored through the native picker to the original GPT-6.3-Astra Max and verified on screen.

Both browser and shell commands launch just the executable. Installed Codex and Claude selected multiple models and effort levels with session-only shortcuts in the same terminal. Antigravity confirmed Neon High and navigated to Orchestrator Carbon without saving a change. Offline tests verify the folder decision comes first, a queued question is sent once after selection, unexpected approvals pause delivery, and CLI failures preserve the other replies. Full-screen Codex uses alternate screen mode, so overlapping rendered answer frames now preserve long replies and references.

Confirmed the final interaction with Claude Code 2.1.346, Codex 0.177.3 and Antigravity 1.5.30. Antigravity loads its model before its mode, so Council waits for the full ready prompt. Verified native Hydrogen Extra High and Carbon planner navigation up to selection without changing defaults. Default launches sent no /model or question. Codex Escape skips only the recognized update and hooks prompts. A fresh launch verified GPT-6.3-Astra Max. All real CLI checks stopped before submitting questions.

Validation passed for bun run typecheck, bun run format:check, bun run lint, bun run test (100 tests, 899 assertions), bun run build, node scripts/smoke.mjs and git diff --check. Biome still warns about two existing broken links in .agent/skills. A compiled talk check with three offline executables verified zero launch arguments, one launch each and six acknowledged replies over two questions.

No chat data migration. Existing saved choices are applied after launch. A running agent can retain its current settings when reset to Default. Antigravity can retain selections outside Council. Unavailable options or changed menus require manual review in the browser or return an error for that agent in the shell.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
The browser, ask and talk now run bare claude, codex and agy commands. Council selects saved models and reasoning levels in the live /model menu, checks the result and then releases queued text. Idle agents can switch in place. CLI updates that change menu text can require manual selection. Verified the installed menus, 100 automated tests, the compiled shell conversation and the embedded browser build.
<!-- SECTION:FINAL_SUMMARY:END -->
