---
id: TASK-26.2
title: >-
  Implement Electrobun app scaffold with desktop-default launch and CLI parity
  entrypoints
status: Done
assignee:
  - '@codex'
created_date: '2026-02-21 21:11'
updated_date: '2026-02-22 12:33'
labels:
  - electrobun
  - runtime
  - cli
  - week-2
milestone: m-4
dependencies:
  - TASK-26.1
references:
  - src/cli/index.ts
  - scripts/cli.cjs
  - scripts/resolveBinary.cjs
  - package.json
documentation:
  - docs/council.md
  - docs/electrobun/guides/hello-world.md
  - docs/electrobun/guides/creating-ui.md
  - README.md
parent_task_id: TASK-26
priority: high
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Introduce the Electrobun runtime scaffold and wire command entrypoints so direct app launch opens the desktop window, while terminal invocation preserves CLI command behavior (`mcp`, `--help`, `--version`) and keeps `council chat` as desktop alias.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Project includes Electrobun build configuration and runtime entrypoints required to launch desktop UI.
- [x] #2 Direct launch path opens desktop interface without requiring CLI flags.
- [x] #3 Terminal command behavior remains compatible for existing CLI usage patterns, including `council mcp`.
- [x] #4 `council chat` remains available and opens/focuses desktop UI instead of starting Bun.serve web chat.
- [x] #5 No legacy web-chat server startup is required for primary UI operation.
- [x] #6 User-facing docs are updated in the same task (`README.md` and `docs/council.md`) to describe desktop-default launch, terminal CLI parity, and `council chat` alias behavior.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
## Implementation Plan (planning only; no code changes yet)

### 0) Lock scope to TASK-26.2 and TASK-26.1 baseline decisions
- Use TASK-26.1 ADR decisions from commit `842a461` as fixed constraints for mode routing and failure behavior.
- Keep this task limited to runtime scaffold + entrypoint behavior + docs updates; do not implement multi-session schema work (TASK-26.3) or desktop bridge APIs (TASK-26.5).

### 1) Add Electrobun scaffold and runtime entrypoint wiring (AC #1)
- Introduce Electrobun project scaffolding required for app launch (config + Bun desktop entrypoint + renderer/view bootstrap) while preserving existing core/module boundaries.
- Add/adjust package scripts and dependencies to support local Electrobun dev/build workflows without replacing TASK-26.7 packaging responsibilities.
- Ensure runtime entrypoint structure clearly separates desktop launch concerns from CLI/MCP dispatch concerns.

### 2) Implement deterministic dual-mode dispatch for desktop-default behavior (AC #2, AC #3, AC #4)
- Add a shared mode-resolution path based on argv precedence from TASK-26.1:
  1. `mcp` -> MCP mode
  2. `--help` / `--version` / unknown command -> CLI semantics
  3. `chat` -> desktop alias (open/focus desktop UI)
  4. no command intent -> desktop-default launch
- Preserve existing CLI contract for terminal usage (`council mcp`, help/version, unknown command exits) and keep MCP server startup behavior unchanged.
- Rewire `chat` so it no longer starts Bun.serve web chat and instead opens/focuses desktop UI.

### 3) Enforce no legacy Bun.serve dependency in primary UI path (AC #5)
- Remove direct `startChatServer` startup from default/no-arg and `chat` command execution paths.
- Keep legacy web-chat transport code out of primary launch flow; any future renderer-service bridge behavior remains for TASK-26.5.

### 4) Update user-facing docs in the same task (AC #6)
- Update `README.md` to document desktop-default launch, CLI parity for terminal commands, and `council chat` alias behavior.
- Update `docs/council.md` run/usage sections to reflect dual-mode behavior and remove references that imply `chat` starts Bun.serve web UI as primary path.
- Keep MCP setup guidance intact while clarifying desktop vs terminal invocation expectations.

### 5) Validation and completion evidence (supports AC #1-#6)
- Run required project checks: `bun run typecheck`, `bun run format:check`.
- Run focused runtime sanity checks for:
  - no-arg invocation (desktop path selection)
  - `mcp` path (stdio startup)
  - `--help` / `--version`
  - `chat` alias routing to desktop path
- Record verification results and AC checklist updates in task notes during implementation.

## Acceptance Criteria Mapping
- AC #1 -> Step 1 + Step 5
- AC #2 -> Step 2 + Step 5
- AC #3 -> Step 2 + Step 5
- AC #4 -> Step 2 + Step 5
- AC #5 -> Step 3 + Step 5
- AC #6 -> Step 4 + Step 5
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
L2 context-hunter classification: high-risk cross-module runtime pivot (CLI entrypoint + desktop scaffold + packaging-facing wrappers + docs contract changes).

Risks / overlap notes (TASK-26.3 and TASK-26.5)
- Overlap with TASK-26.3 (multi-session core): TASK-26.2 must not alter state schema/service semantics; keep current core APIs untouched and consume existing service contracts.
- Overlap with TASK-26.5 (desktop bridge): TASK-26.2 should only scaffold desktop runtime/mode dispatch and avoid introducing full renderer<->service action APIs, summon/settings RPC, or live-update bridge contracts.
- Shared risk boundary: removing Bun.serve from primary launch flow in TASK-26.2 must not pre-commit transport API shapes that TASK-26.5 owns.
- Sequencing guard: runtime entrypoint abstractions in TASK-26.2 should expose minimal, stable handoff points so TASK-26.5 can plug bridge transport without reworking CLI mode logic.

Implementation started in isolated branch `tasks/26.2-electrobun-scaffold-dual-mode-entrypoints`.

Scope enforcement: implementing only TASK-26.2 runtime scaffold + CLI/desktop dispatch + docs updates. No TASK-26.3 state/schema changes and no TASK-26.5 desktop bridge API implementation.

First implementation slice underway: add Electrobun scaffold files and rewire `src/cli/index.ts` mode dispatch so no-arg launch and `council chat` route to desktop launch path, while preserving `council mcp`, `--help`, and `--version` CLI behavior.

Implemented runtime scaffold + dispatch/doc slices:
- Added Electrobun scaffold files: `electrobun.config.ts`, `src/desktop/bun/index.ts`, and `src/desktop/views/council/*` placeholder UI shell.
- Added desktop launcher utility `src/cli/desktopLauncher.ts` with deterministic command resolution and override envs (`COUNCIL_DESKTOP_COMMAND`, `COUNCIL_DESKTOP_ARGS`) for controlled runtime sanity checks.
- Updated `src/cli/index.ts` dispatch: no-arg now routes to desktop launch, `chat` is a desktop alias, `mcp`/help/version flow remains CLI-first.
- Removed Bun.serve chat startup from primary entrypoint path by deleting `startChatServer` usage in CLI routing.
- Updated docs scope for TASK-26.2: `README.md` and `docs/council.md` now describe desktop-default launch, `council chat` alias semantics, and MCP terminal parity.

Verification executed in isolated workspace `../agents-council-copies/agents-council-26.2`:
- Required checks: `bun run typecheck` -> pass (`tsc --noEmit`), `bun run format:check` -> pass (`Checked 40 files ... No fixes applied`).
- Runtime sanity (compiled binary after `bun run build`):
  - `COUNCIL_DESKTOP_COMMAND=/usr/bin/true ./dist/council` -> exit 0 (no-arg dispatch goes through desktop launch path).
  - `COUNCIL_DESKTOP_COMMAND=/usr/bin/true ./dist/council chat` -> exit 0 (chat alias routes to desktop launch path).
  - `./dist/council --help` -> exit 0 with CLI usage output.
  - `./dist/council --version` -> exit 0 (`0.4.0`).
  - `./dist/council mcp` (started then terminated after 1s) -> startup log observed: `Council MCP server running on stdio`.
- Electrobun scaffold sanity:
  - `bun run desktop:build` -> exit 0.
  - `bun run desktop:dev` after build launched app runtime successfully (launcher + `views://council/index.html` load logs observed), then terminated for test control.

Follow-up review fix (PR #4 comment `r2836801222`): desktop launch resolution no longer depends solely on source-checkout project root detection.

Updated `src/cli/desktopLauncher.ts` launch order:
1. explicit override via `COUNCIL_DESKTOP_COMMAND` (unchanged precedence),
2. repo dev mode via `bun run desktop:dev` when project root is detected,
3. packaged-install desktop executable discovery from cwd/argv/execPath ancestor roots (`council-desktop` + macOS app bundle candidates).

This allows non-repo/global-style binary execution paths to launch desktop mode without requiring the override env when packaged desktop executable artifacts are present.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Implemented TASK-26.2 by adding an Electrobun desktop scaffold, introducing desktop-default CLI dispatch, and updating user-facing launch documentation.

What changed:
- Added Electrobun scaffold and entrypoints:
  - `electrobun.config.ts`
  - `desktop/bun/index.ts`
  - `desktop/views/council/index.ts`
  - `desktop/views/council/index.html`
  - `desktop/views/council/styles.css`
- Added desktop launcher helper `src/cli/desktopLauncher.ts` with deterministic launch resolution and test override env support (`COUNCIL_DESKTOP_COMMAND`, `COUNCIL_DESKTOP_ARGS`).
- Updated `src/cli/index.ts` mode behavior:
  - no-arg invocation launches desktop mode by default
  - `council chat` is retained as a desktop compatibility alias
  - `council mcp`, `--help`, and `--version` behavior remains CLI-compatible
  - legacy Bun.serve chat startup path removed from primary CLI routing
- Updated docs to match runtime behavior:
  - `README.md`
  - `docs/council.md`
- Updated package/runtime setup:
  - `package.json` scripts: `desktop:dev`, `desktop:build`
  - dev dependency: `electrobun@1.13.1`
  - lockfile updated (`bun.lock`)

Verification evidence:
- `bun run typecheck` -> pass
- `bun run format:check` -> pass
- `bun run build` -> pass
- Runtime sanity checks (compiled binary):
  - `COUNCIL_DESKTOP_COMMAND=/usr/bin/true ./dist/council` -> exit 0
  - `COUNCIL_DESKTOP_COMMAND=/usr/bin/true ./dist/council chat` -> exit 0
  - `./dist/council --help` -> exit 0 (usage output)
  - `./dist/council --version` -> exit 0 (`0.4.0`)
  - `./dist/council mcp` -> startup log observed: `Council MCP server running on stdio`
- Electrobun scaffold sanity:
  - `bun run desktop:build` -> pass
  - `bun run desktop:dev` after build -> launcher started and loaded `views://council/index.html` (terminated intentionally after smoke run)

Delivery metadata:
- Branch: `tasks/26.2-electrobun-scaffold-dual-mode-entrypoints`
- Commit: `9766500`
- PR: https://github.com/MrLesk/agents-council/pull/4

Boundary notes for downstream tasks:
- TASK-26.5 blocker: desktop UI is scaffold-only in this task; bridge APIs for council actions/summon/live updates are intentionally not implemented here.
- TASK-26.7 blocker: npm/distribution packaging still targets CLI optional binary packages; Electrobun desktop artifact packaging migration remains TASK-26.7 scope.
<!-- SECTION:FINAL_SUMMARY:END -->
