---
id: TASK-26.5
title: >-
  Implement desktop bridge for council actions, summon flows, and live state
  updates
status: Done
assignee:
  - '@codex'
created_date: '2026-02-21 21:11'
updated_date: '2026-02-22 12:36'
labels:
  - desktop
  - bridge
  - summon
  - week-4
milestone: m-4
dependencies:
  - TASK-26.2
  - TASK-26.3
references:
  - src/interfaces/chat/server.ts
  - src/interfaces/chat/ui/api.ts
  - src/interfaces/chat/ui/hooks/useCouncil.ts
  - src/core/services/council/summon.ts
  - src/core/state/watcher.ts
documentation:
  - docs/electrobun/apis/browser-view.md
  - docs/electrobun/apis/browser/electroview-class.md
  - docs/electrobun/apis/events.md
parent_task_id: TASK-26
priority: high
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Provide the Electrobun-side application bridge between desktop renderer and core council services, including council actions, summon/settings operations, and live state notifications without Bun.serve HTTP/WebSocket dependencies.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Desktop renderer can execute start/join/get/send/close council actions through the new bridge.
- [x] #2 Summon settings and summon-agent flows are fully accessible through desktop bridge APIs.
- [x] #3 Live update notifications propagate to renderer when council state changes.
- [x] #4 Desktop bridge error handling provides actionable messages equivalent to current UI behavior.
- [x] #5 Legacy Bun.serve-specific transport dependencies are removed from the primary UI path.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
## L2 Context Brief (context-hunter)

- Complexity classification: **L2** (cross-module transport replacement spanning desktop runtime, renderer API/hook behavior, summon/settings actions, and live-update propagation).
- Analogous files reviewed:
  - `src/interfaces/chat/server.ts`
  - `src/interfaces/chat/ui/api.ts`
  - `src/interfaces/chat/ui/hooks/useCouncil.ts`
  - `src/interfaces/chat/ui/pages/Hall.tsx`
  - `src/core/state/watcher.ts`
  - `src/core/services/council/summon.ts`
  - `src/interfaces/mcp/mapper.ts`
  - `src/interfaces/mcp/dtos/types.ts`
  - `src/interfaces/mcp/server.ts`
  - TASK-26.2 commit snapshot `9766500` (`electrobun.config.ts`, `desktop/bun/index.ts`, `src/cli/desktopLauncher.ts`, updated `src/cli/index.ts`)
  - TASK-26.3 commit snapshot `c3a690f` (`src/core/services/council/*`, `src/core/state/fileStateStore.ts`, mapper compatibility)
  - Electrobun docs: `docs/electrobun/apis/browser-view.md`, `docs/electrobun/apis/browser/electroview-class.md`, `docs/electrobun/apis/events.md`, `docs/electrobun/apis/browser-window.md`
- Patterns to preserve:
  - Business logic remains in core services; transport layers only map inputs/outputs and errors.
  - Reuse existing mapper conventions (`snake_case` DTOs at transport boundaries).
  - Keep live-update signaling coarse-grained (`state-changed`) and debounce file-watch events via existing watcher helper.
  - Preserve current UI-facing error strings/behavior (`postJson`-style actionable messages consumed by `useCouncil` and Hall/Settings flows).
- Reusable utilities/components identified:
  - `watchCouncilState` for change detection.
  - Existing council/summon handlers currently embedded in `server.ts` as extraction candidates.
  - Existing UI hook/action boundaries (`useCouncil`, `api.ts`) as stable surface for TASK-26.6.
- Risks/unknowns discovered:
  - Current isolated branch baseline is pre-TASK-26.2/26.3 code; implementation must first align to dependency outputs before bridge wiring.
  - TASK-26.4 may evolve session-targeted MCP contracts while TASK-26.5 is in flight; avoid coupling desktop bridge API types directly to MCP tool DTO shapes.
  - TASK-26.6 depends on stable renderer-facing APIs; avoid churn in hook signatures while changing transport internals.

## Implementation Plan (planning-only)

### 0) Dependency alignment gate (TASK-26.2 + TASK-26.3 prerequisite)
- Ensure branch runtime baseline includes completed dependency outputs from TASK-26.2 and TASK-26.3 before implementing TASK-26.5 bridge behavior.
- Confirm desktop scaffold files (`electrobun.config.ts`, `desktop/bun/index.ts`, desktop views) and multi-session core/service changes are present in working tree.

### 1) Extract transport-neutral council/summon action handlers
- Split HTTP/WebSocket-specific concerns out of `src/interfaces/chat/server.ts` and move action execution into a shared, transport-agnostic module.
- Keep DTO mapping and validation behavior consistent with existing API contract (same input fields and same actionable error messaging semantics).
- Ensure shared handlers cover all required operations: `start`, `join`, `getCurrentSessionData`, `send`, `close`, summon settings/model refresh/update, summon agent, global settings read/update.

### 2) Define desktop bridge RPC contract and shared types
- Add explicit typed bridge contract for renderer↔bun interactions, including:
  - Request/response methods for council actions + summon/settings actions.
  - One-way message channel for state-change notifications (`state-changed`).
- Keep this bridge contract independent from MCP tool schemas to prevent TASK-26.4 coupling.

### 3) Implement Electrobun-side bridge in desktop runtime
- Upgrade `desktop/bun/index.ts` from scaffold to bridge-aware runtime:
  - Instantiate `BrowserWindow` with RPC handlers wired to shared action module.
  - Start/stop state watcher (`watchCouncilState`) with desktop lifecycle and publish bridge messages to renderer on changes.
  - Ensure watcher cleanup on app/window shutdown paths.

### 4) Replace renderer transport implementation (fetch/WebSocket -> bridge RPC/messages)
- Refactor `src/interfaces/chat/ui/api.ts` to call bridge RPC methods instead of HTTP endpoints.
- Replace `resolveWebSocketUrl` and browser `WebSocket` dependency in `src/interfaces/chat/ui/hooks/useCouncil.ts` with bridge message subscription/reconnect-safe listener semantics.
- Keep hook/public API method signatures stable so TASK-26.6 can focus on canonical UI integration rather than transport internals.

### 5) Primary-path removal strategy for Bun.serve/WebSocket dependency
- Remove Bun.serve/WebSocket as required runtime dependencies for desktop primary path:
  - Desktop launch path must not require local HTTP routes (`/start-council`, etc.) or `/ws` upgrades.
  - Renderer must operate without `window.location`-derived transport URLs.
- Keep any legacy Bun.serve adapter, if retained temporarily, clearly outside the primary desktop path and non-blocking for desktop operation.
- Validate that `council` default launch and `council chat` alias (from TASK-26.2 behavior) operate through desktop bridge path only.

### 6) Error parity and behavior compatibility hardening
- Normalize bridge error propagation so UI sees actionable messages equivalent to existing chat behavior.
- Preserve expected user-facing failures (invalid payloads, missing active session/request, unsupported agent/model, summon failures) without generic opaque errors.

### 7) Validation and completion evidence
- Targeted checks:
  - Desktop bridge action smoke coverage for start/join/get/send/close.
  - Summon/settings flows through bridge.
  - Live update propagation under real state changes.
- Required repository checks:
  - `bun run typecheck`
  - `bun run format:check`

## Acceptance Criteria Mapping
- AC #1 (desktop action bridge start/join/get/send/close) -> Steps 1, 2, 3, 4, 7
- AC #2 (summon settings + summon flows via bridge) -> Steps 1, 2, 3, 4, 7
- AC #3 (live updates propagate to renderer) -> Steps 3, 4, 7
- AC #4 (actionable error handling parity) -> Steps 1, 4, 6, 7
- AC #5 (remove Bun.serve/WebSocket from primary UI path) -> Steps 4, 5, 7
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Planning-only setup complete in isolated workspace `../agents-council-copies/agents-council-26.5` on branch `tasks/26.5-desktop-bridge-council-actions`.

Overlap/risk note with TASK-26.4: avoid reusing MCP tool DTO contracts directly in desktop bridge interfaces, because TASK-26.4 is actively evolving explicit session-targeted MCP schemas and validations. Bridge contract will stay transport-local and map to core service operations to reduce churn and merge conflicts.

Overlap/risk note with TASK-26.6: TASK-26.6 depends on stable renderer-facing action methods and live-update event semantics. To minimize UI rework risk, TASK-26.5 keeps `useCouncil`/UI call surfaces stable while replacing only underlying transport implementation.

Discovery risk note: branch baseline currently reflects pre-TASK-26.2/26.3 code in-tree; implementation phase will include a dependency-alignment gate before bridge changes to prevent rework against stale CLI/runtime and single-session assumptions.

Mandatory dependency alignment complete before implementation: cherry-picked TASK-26.2 commit `9766500` (new local commit `e7b2ec9`) and TASK-26.3 commit `c3a690f` (new local commit `19bb231`) onto branch `tasks/26.5-desktop-bridge-council-actions`.

Implementation completed in commit `faaaecd` on branch `tasks/26.5-desktop-bridge-council-actions`; pushed to `github/tasks/26.5-desktop-bridge-council-actions`.

PR opened: https://github.com/MrLesk/agents-council/pull/6

Verification evidence (focused flows + required checks): `bun run typecheck` (pass), `bun run format:check` (pass), `bun test src/interfaces/chat/bridge/actions.test.ts` (pass: start/join/get/send/close flow, summon/settings flow, watcher-driven live update notifications), `bun run desktop:build` (pass), `bun run build` (pass), `COUNCIL_DESKTOP_COMMAND=/usr/bin/true ./dist/council` (pass), `COUNCIL_DESKTOP_COMMAND=/usr/bin/true ./dist/council chat` (pass), `./dist/council --help` (pass), `./dist/council --version` (pass `0.4.0`).

Primary-path transport removal evidence: no `Bun.serve`/`WebSocket` usage in desktop runtime entrypoints (`src/cli/index.ts`, `desktop/bun/index.ts`), while legacy web adapter remains isolated in `src/interfaces/chat/server.ts` as non-primary fallback.

Residual risk for TASK-26.6: canonical Design Council Hall integration may require additional state/session UI surface (sidebar chronicle + explicit multi-session selection) beyond current active-session bridge contract; task 26.6 should avoid bypassing bridge abstractions and instead extend bridge contract in a backward-compatible way if new UI controls require session-targeted operations.

Review fix for PR #6 unresolved P1 (packaged desktop launch outside source checkout): cherry-picked `de418df` into TASK-26.5 branch as commit `a748860` (`src/cli/desktopLauncher.ts`).

Sanity verification after review fix: `bun run typecheck` pass; `bun run format:check` pass; packaged-path launch check from temp directory with sidecar `council-desktop` binary recorded launch sources `default` (no-arg) and `chat` (`council chat`), confirming packaged executable discovery works outside source checkout; override/dev behavior sanity verified with stubbed `Bun.spawn` showing `bun run desktop:dev` selected in source checkout without overrides and `COUNCIL_DESKTOP_COMMAND` still taking precedence.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Implemented TASK-26.5 by replacing the primary desktop UI transport with an Electrobun bridge and moving council/summon/settings execution into shared transport-neutral handlers.

What changed:
- Added shared desktop bridge contract and action layer:
  - `src/interfaces/chat/bridge/contract.ts`
  - `src/interfaces/chat/bridge/actions.ts`
  - `src/interfaces/chat/bridge/actions.test.ts`
- Upgraded desktop runtime bridge wiring:
  - `desktop/bun/index.ts` now defines BrowserView RPC handlers for council actions, summon/settings APIs, and state-change notifications.
  - `desktop/views/council/index.ts` now bootstraps Electroview RPC client, exposes `window.__COUNCIL_DESKTOP_BRIDGE__`, and loads the existing React UI entrypoint.
  - `desktop/views/council/index.html` now mounts the React root and loads bundled chat styles/scripts.
  - `electrobun.config.ts` now copies canonical chat UI stylesheet into desktop view bundle.
- Refactored legacy chat server to consume shared action handlers:
  - `src/interfaces/chat/server.ts` now acts as HTTP/WebSocket adapter only.
- Switched UI transport to bridge-first with legacy fallback:
  - `src/interfaces/chat/ui/api.ts` now resolves desktop bridge first and falls back to HTTP/WebSocket only when bridge is unavailable.
  - `src/interfaces/chat/ui/hooks/useCouncil.ts` now subscribes to bridge state-change notifications (or websocket fallback) while keeping hook public surface stable.
- Hardened state watcher matching for atomic-write side files:
  - `src/core/state/watcher.ts` now treats sibling `state.json.*` events as state-change triggers, improving live-update reliability with atomic write patterns.

Verification run:
- `bun run typecheck` -> pass
- `bun run format:check` -> pass
- `bun test src/interfaces/chat/bridge/actions.test.ts` -> pass (3 tests)
  - start/join/get/send/close flow
  - summon/settings flow
  - live update propagation via watcher notifications
- `bun run desktop:build` -> pass
- `bun run build` -> pass
- `COUNCIL_DESKTOP_COMMAND=/usr/bin/true ./dist/council` -> pass
- `COUNCIL_DESKTOP_COMMAND=/usr/bin/true ./dist/council chat` -> pass
- `./dist/council --help` -> pass
- `./dist/council --version` -> pass (`0.4.0`)

Delivery metadata:
- Branch: `tasks/26.5-desktop-bridge-council-actions`
- Commit: `faaaecd`
- PR: https://github.com/MrLesk/agents-council/pull/6
<!-- SECTION:FINAL_SUMMARY:END -->
