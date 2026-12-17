---
id: TASK-26.3
title: Upgrade core council state and service layer for multi-session lifecycle
status: Done
assignee:
  - '@codex'
created_date: '2026-02-21 21:11'
updated_date: '2026-02-21 23:18'
labels:
  - core
  - state
  - multi-session
  - week-2
  - week-3
milestone: m-4
dependencies:
  - TASK-26.1
references:
  - src/core/services/council/index.ts
  - src/core/services/council/types.ts
  - src/core/state/fileStateStore.ts
  - src/core/state/fileStore.ts
documentation:
  - docs/council.md
parent_task_id: TASK-26
priority: high
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Evolve the council domain model from single-session state to multi-session lifecycle management, including active-session selection, archive-ready history, and migration from existing persisted state.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Core state schema supports multiple sessions with clear active-session semantics.
- [x] #2 Existing single-session persisted state is migrated safely without data loss or invalid state.
- [x] #3 Council service operations can create, list, retrieve, and update sessions using deterministic rules.
- [x] #4 Participant/request/feedback relationships remain consistent per session.
- [x] #5 State locking and atomic-write guarantees remain intact after schema evolution.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
## L2 Context Brief (context-hunter)

- Complexity classification: **L2** (cross-module schema evolution touching `src/core/services/council`, `src/core/state`, summon flow, MCP mapper contracts, and downstream UI/MCP dependencies).
- Analogous files reviewed:
  - `src/core/services/council/index.ts`
  - `src/core/services/council/types.ts`
  - `src/core/services/council/summon.ts`
  - `src/core/state/fileStateStore.ts`
  - `src/core/state/fileStore.ts`
  - `src/core/config/summonSettings.ts`
  - `src/interfaces/mcp/mapper.ts`
  - `src/interfaces/mcp/dtos/types.ts`
  - `src/interfaces/chat/ui/hooks/useCouncil.ts`
  - `docs/council.md`, `docs/ui-spec.md`, `docs/ui-implementation-progress.md`, `plan.md`
- Patterns to preserve:
  - Core business logic remains in `src/core/services/*`; adapters only map DTOs (`src/interfaces/mcp/mapper.ts`).
  - Persistence updates must go through `withFileLock` + `writeJsonFileAtomic` for serialized writes and rename-based atomicity.
  - State path resolution and lockfile semantics remain centralized in `src/core/state/*`.
- Reusable utilities confirmed:
  - `withFileLock`, `writeJsonFileAtomic`, `ensureFileDirectory`, `readJsonFile` from `src/core/state/fileStore.ts`.
  - `updateParticipant` helper in `src/core/services/council/index.ts`.
- Silent conventions/risks found:
  - Current state and DTOs are single-session (`state.session` + global arrays); changing shape will ripple into MCP mapper/UI types.
  - `summon.ts` directly references `state.session` and current request lookup; must be kept session-consistent under multi-session.
  - Existing parse fallback behavior (`SyntaxError -> fallback`) can hide corruption; migration must avoid destructive writes on invalid legacy input.

## Implementation Plan (No code yet)

1. **Introduce v2 core state model with explicit multi-session identity**
- Add session-scoped fields to core types so relationships are explicit and deterministic (sessions collection + active-session pointer + session-linked request/feedback/participant records).
- Keep deterministic ordering semantics documented in code (active first, then newest by `createdAt`) for list/read operations.
- AC mapping: **#1, #3, #4**.
- Primary files: `src/core/services/council/types.ts`, `src/core/services/council/index.ts`.

2. **Add migration pipeline from single-session (v1) to multi-session (v2)**
- Implement a versioned migration path that transforms existing persisted v1 shape into canonical v2 shape without dropping request/feedback/participant history.
- Migration must derive a stable active session when v1 has `session`; otherwise preserve empty-state semantics.
- Validate referential integrity during migration (session ids, request ownership, feedback/request linkage, participant session linkage) and fail fast on unrecoverable structure.
- AC mapping: **#2, #4**.
- Primary files: `src/core/state/fileStateStore.ts` (migration + normalization entry), plus type guards in `src/core/services/council/types.ts` or colocated helpers.

3. **Preserve locking/atomic-write guarantees while applying migration and updates**
- Ensure migration+write occurs inside existing lock boundary during `update` path.
- Keep write path atomic (`writeJsonFileAtomic`) and only persist post-validation canonical state.
- Ensure failures during migration do not overwrite existing file with fallback/empty state.
- AC mapping: **#2, #5**.
- Primary files: `src/core/state/fileStateStore.ts`, `src/core/state/fileStore.ts` (only if shared helper adjustment is required).

4. **Refactor CouncilService operations to session-aware deterministic APIs**
- Implement/create internal session lifecycle operations (create/list/get/update active session) and route existing `start/join/get/send/close` through these deterministic session primitives.
- Preserve existing behavior defaulting to active session for compatibility until TASK-26.4 adds explicit tool-level session selection.
- Keep participant/request/feedback writes bound to a specific session id.
- AC mapping: **#1, #3, #4**.
- Primary files: `src/core/services/council/index.ts`.

5. **Update summon flow to honor session-scoped relationships**
- Adjust summon helpers to resolve active/target session using the same core session resolution rules and to append participant/feedback within that session.
- Maintain existing summon UX behavior while preventing cross-session participant/feedback leakage.
- AC mapping: **#3, #4**.
- Primary file: `src/core/services/council/summon.ts`.

6. **Bridge compatibility layer for downstream MCP/UI tasks**
- Keep mapper-facing response compatibility for current active-session consumers while exposing core structures needed by TASK-26.4 (session-targeted MCP inputs) and TASK-26.6 (sidebar session chronicle).
- Limit schema-breaking adapter changes in this task to what is required for compile/runtime correctness; full MCP contract evolution remains TASK-26.4.
- AC mapping: **#1, #3**.
- Primary files: `src/interfaces/mcp/mapper.ts`, `src/interfaces/mcp/dtos/types.ts` (minimal compatibility updates only if required by core type changes).

7. **Add targeted regression coverage for migration + locking invariants**
- Add tests for: v1->v2 migration fidelity, active-session resolution, session-scoped relationship integrity, and concurrent update safety with valid JSON persistence.
- Validate no regressions in type safety/formatting gates.
- AC mapping: **#2, #4, #5**.
- Validation commands: `bun run typecheck`, `bun run format:check`.

## Migration / Locking Safeguards (explicit)

- Use a **versioned migrator** (`version: 1 -> 2`) and keep migration idempotent.
- Perform migration under **file lock** before any persisted rewrite.
- Persist only **validated canonical v2 state** via atomic rename write.
- On migration validation failure, **abort without writing** and return actionable error.
- Preserve lockfile cleanup behavior and timeout semantics currently implemented in `withFileLock`.

## Blast Radius Summary

- Core state/service: `src/core/services/council/types.ts`, `src/core/services/council/index.ts`, `src/core/services/council/summon.ts`, `src/core/state/fileStateStore.ts`.
- Potential adapter impact: `src/interfaces/mcp/mapper.ts`, `src/interfaces/mcp/dtos/types.ts`, `src/interfaces/chat/ui/hooks/useCouncil.ts` (type drift only; major contract change deferred to TASK-26.4/26.5).
- Documentation touch expected in execution phase for behavior clarification in `docs/council.md` if needed by accepted scope.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Planning-only update: set TASK-26.3 to In Progress, assigned @codex, and switched isolated branch to `tasks/26.3-multi-session-core-state-service` in `../agents-council-copies/agents-council-26.3`.

Overlap/risk notes:
- With TASK-26.4 (MCP session targeting): risk of duplicate session-selection logic if core service does not provide one deterministic resolver. Mitigation in this task: centralize session resolution in core and keep MCP contract expansion explicitly deferred to TASK-26.4.
- With TASK-26.6 (canonical sidebar/hall multi-session UI): risk of UI coupling to transient array ordering or mixed-session records. Mitigation in this task: provide stable session ordering semantics and strict session-scoped request/feedback/participant linkage so UI can render chronicle + active selection without ad-hoc filtering.
- Additional coordination note: TASK-26.5 bridge depends on this task’s core state semantics; any shape changes should be documented in task notes to avoid transport-layer reinterpretation.

Implementation progress (in branch `tasks/26.3-multi-session-core-state-service`): refactored core council schema/service to v2 multi-session model (`activeSessionId` + `sessions[]` + session-scoped request/feedback/participant relations), added core session lifecycle methods (list/get/set-active), and updated summon path to bind operations to captured session id to prevent cross-session writes.

Added state migration/validation pipeline in `src/core/state/fileStateStore.ts` with legacy v1 -> v2 normalization, referential integrity checks, strict malformed-JSON handling (no silent fallback overwrite), and canonical write normalization under existing file-lock + atomic rename path.

Added targeted verification tests in `src/core/state/fileStateStore.test.ts` and `src/core/services/council/index.test.ts` for migration fidelity, malformed-state safety, concurrent update lock/atomic behavior, deterministic session list/retrieve/update flow, and per-session relationship consistency.

Verification run (isolated workspace):
- `bun test src/core/state/fileStateStore.test.ts src/core/services/council/index.test.ts` -> pass (4 tests, 0 fail)
- `bun run typecheck` -> pass (`tsc --noEmit`)
- `bun run format:check` -> pass (`biome check --formatter-enabled=true --linter-enabled=false .`)
Targeted migration/locking evidence includes: legacy v1->v2 migration fidelity, malformed JSON no-overwrite safeguard, concurrent store update lock cleanup with valid JSON persistence, deterministic session list/get/set-active behavior, and per-session request/feedback/participant consistency assertions.

Handoff notes for TASK-26.4: core now supports deterministic session selection (`listSessions`, `getSessionData`, `setActiveSession`) and session-bound writes; MCP schema/tool-level explicit session targeting can be implemented against these methods without reworking core persistence semantics.

Handoff notes for TASK-26.6: core state now preserves multi-session history with explicit session-scoped relationships and stable session sorting helper semantics (`sortSessionsForListing`), enabling sidebar chronicle + active-session rendering without cross-session message contamination.

Delivery metadata: pushed branch `tasks/26.3-multi-session-core-state-service` (commit `c3a690f`) and opened PR `TASK-26.3 - Upgrade core council state and service layer for multi-session lifecycle`: https://github.com/MrLesk/agents-council/pull/3
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Implemented TASK-26.3 by upgrading core council persistence and service logic to a multi-session model with safe legacy migration while preserving lock/atomic guarantees.

What changed:
- Evolved core schema (`src/core/services/council/types.ts`) from single `session` to multi-session state with `activeSessionId`, `sessions[]`, and session-scoped `request/feedback/participant` relations.
- Refactored core service (`src/core/services/council/index.ts`) to support deterministic multi-session lifecycle operations:
  - retained existing implicit-active APIs (`startCouncil`, `getCurrentSessionData`, `sendResponse`, `closeCouncil`)
  - added core session operations for downstream use (`listSessions`, `getSessionData`, `setActiveSession`)
  - added session-bound response helper used by summon flows.
- Reworked state store (`src/core/state/fileStateStore.ts`) with:
  - v1->v2 migration path,
  - canonical normalization/validation,
  - referential integrity checks across sessions/requests/feedback/participants,
  - strict malformed-JSON handling (fail fast, no silent fallback overwrite),
  - continued file-lock + atomic-write persistence semantics.
- Updated summon service (`src/core/services/council/summon.ts`) to bind pending markers/read/write operations to the captured session id, preventing cross-session leakage during concurrent session activity.
- Added compile-safe MCP compatibility shim (`src/interfaces/mcp/mapper.ts`) so current adapters continue to emit active-session view DTOs without introducing TASK-26.4 contract changes.
- Added targeted tests:
  - `src/core/state/fileStateStore.test.ts`
  - `src/core/services/council/index.test.ts`

Verification evidence:
- `bun test src/core/state/fileStateStore.test.ts src/core/services/council/index.test.ts` -> pass (4 tests, 0 fail)
- `bun run typecheck` -> pass (`tsc --noEmit`)
- `bun run format:check` -> pass (`biome check --formatter-enabled=true --linter-enabled=false .`)

Delivery metadata:
- Branch: `tasks/26.3-multi-session-core-state-service`
- Commit: `c3a690f`
- PR: https://github.com/MrLesk/agents-council/pull/3
<!-- SECTION:FINAL_SUMMARY:END -->
