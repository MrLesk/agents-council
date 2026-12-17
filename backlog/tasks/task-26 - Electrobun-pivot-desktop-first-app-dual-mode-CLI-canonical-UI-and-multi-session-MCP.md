---
id: TASK-26
title: >-
  Electrobun pivot: desktop-first app, dual-mode CLI, canonical UI, and
  multi-session MCP
status: Done
assignee: []
created_date: '2026-02-21 21:11'
updated_date: '2026-02-21 23:51'
labels:
  - electrobun
  - desktop
  - cli
  - mcp
  - ui
  - multi-session
milestone: m-4
dependencies: []
references:
  - src/cli/index.ts
  - src/interfaces/mcp/server.ts
  - src/interfaces/chat/server.ts
  - src/core/services/council/index.ts
  - src/core/state/fileStateStore.ts
  - Design Council Hall Interface/src/app/App.tsx
documentation:
  - docs/electrobun.md
  - docs/ui-spec.md
  - docs/ui-implementation-progress.md
  - docs/council.md
priority: high
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Deliver the product pivot from web UI + Bun-compiled CLI to an Electrobun desktop architecture while retaining terminal-based CLI use, adopting the canonical "Design Council Hall Interface", and enabling multi-session workflows with MCP session selection.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Launching the built app directly opens the desktop Council interface by default on supported platforms.
- [x] #2 Invoking the binary from terminal preserves CLI usage for council operations, including MCP server startup behavior.
- [x] #3 The production UI uses the canonical Council Sidebar + Council Hall structure from the design bundle and is wired to real council data/operations.
- [x] #4 Council state supports multi-session workflows with explicit session targeting in MCP interactions.
- [x] #5 Distribution remains a single user-facing npm package with platform-specific optional dependency packages and cross-platform release validation.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Week 1: TASK-26.1 (architecture + compatibility ADR) to lock runtime modes, design-bundle remediation, and platform constraints.

Week 2: TASK-26.2 (Electrobun scaffold + dual-mode entrypoints) and TASK-26.3 (multi-session core schema/service) begin after TASK-26.1.

Week 3-4: TASK-26.4 evolves MCP contract for explicit session targeting after TASK-26.3. TASK-26.5 builds desktop bridge after TASK-26.2 + TASK-26.3.

Week 5: TASK-26.6 ports canonical Council Hall UI and wires real data/summon flows after TASK-26.5.

Week 6: TASK-26.7 completes CI/release/npm packaging migration after TASK-26.2 + TASK-26.4, including required developer/release documentation updates in the same implementation task.

Documentation workflow decision:
- Documentation updates are embedded in the owning implementation tasks (TASK-26.2, TASK-26.4, TASK-26.7) rather than a standalone docs-only follow-up task.

Delivery decisions locked with user:
- Timeline horizon: 6 weeks.
- Rollout scope: all platforms now.
- CLI behavior priority: preserve existing terminal contract.
- UI migration mode: canonical design + full functional integration.
- Session scope: multi-session now.
- Requirement priority: allow MCP contract changes to support session selection.
- Packaging: single user-facing npm package with platform optional dependency packages.
- `council chat`: retained as alias to desktop app behavior.
<!-- SECTION:PLAN:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Delivered the TASK-26 Electrobun pivot end-to-end through seven completed subtasks, each with implementation PRs, verification evidence, and updated task records.

Completed subtask PRs:
- TASK-26.1: https://github.com/MrLesk/agents-council/pull/2
- TASK-26.2: https://github.com/MrLesk/agents-council/pull/4
- TASK-26.3: https://github.com/MrLesk/agents-council/pull/3
- TASK-26.4: https://github.com/MrLesk/agents-council/pull/5
- TASK-26.5: https://github.com/MrLesk/agents-council/pull/6
- TASK-26.6: https://github.com/MrLesk/agents-council/pull/8
- TASK-26.7: https://github.com/MrLesk/agents-council/pull/7

Outcome by parent acceptance criteria:
1) Desktop-default launch: implemented via Electrobun scaffold and CLI dispatch updates (TASK-26.2).
2) Terminal CLI parity: preserved for `mcp`, `--help`, `--version`, and `chat` alias behavior (TASK-26.2, TASK-26.5).
3) Canonical UI adoption: production renderer migrated to canonical Sidebar + Hall structure with real session/summon/settings integration (TASK-26.6).
4) Multi-session + explicit MCP targeting: core state/service migrated to multi-session and MCP tools evolved to explicit `session_id` targeting with migration docs (TASK-26.3, TASK-26.4).
5) Distribution model migration: CI/release/npm packaging updated for Electrobun desktop+CLI artifacts with single user-facing package + platform optionals (TASK-26.7).

Definition-of-done coverage:
- Cross-platform validation is implemented in CI/release/install-sanity workflow changes for macOS/Windows/Linux paths, with local verification evidence captured per subtask and workflow matrix updates in TASK-26.7.
- Upgrade notes and migration expectations are documented in updated `docs/council.md`, `docs/mcp.md`, and packaging/developer docs from TASK-26.7.

Residual rollout note:
- Public release tagging should follow merge and CI-green status of PRs above, especially to ensure packaged artifacts include the canonical UI integration from TASK-26.6.
<!-- SECTION:FINAL_SUMMARY:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Cross-platform smoke validation covers desktop launch mode and terminal CLI mode on macOS, Windows, and Linux.
- [x] #2 Upgrade notes document MCP contract changes and migration expectations for clients.
<!-- DOD:END -->
