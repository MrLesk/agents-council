---
id: TASK-26.4
title: Evolve MCP tools for explicit session selection in multi-session councils
status: Done
assignee:
  - '@codex'
created_date: '2026-02-21 21:11'
updated_date: '2026-02-22 12:30'
labels:
  - mcp
  - api
  - multi-session
  - week-3
  - week-4
milestone: m-4
dependencies:
  - TASK-26.3
references:
  - src/interfaces/mcp/server.ts
  - src/interfaces/mcp/mapper.ts
  - src/interfaces/mcp/dtos/types.ts
  - src/core/services/council/index.ts
documentation:
  - docs/mcp.md
  - docs/council.md
parent_task_id: TASK-26
priority: high
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Update MCP council tool contracts and behavior so agents can target specific sessions explicitly in a multi-session environment, with clear validation and response semantics.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 MCP tool schemas include explicit session targeting where required for deterministic multi-session operations.
- [x] #2 Server validation and errors clearly handle missing, invalid, or closed session targets.
- [x] #3 Markdown and JSON tool outputs reflect session-scoped behavior consistently.
- [x] #4 MCP Inspector validation covers session-specific start/join/get/send/close flows.
- [x] #5 MCP documentation updates are delivered in the same task (`docs/mcp.md` and `docs/council.md`) and include explicit migration notes for clients moving from implicit-session behavior to session-targeted calls.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
## L2 Context Brief (context-hunter)

- Complexity classification: **L2** (cross-module MCP contract + mapper + DTO changes with dependency on TASK-26.3 core session APIs and user-facing migration/docs impact).
- Analogous files reviewed:
  - `src/interfaces/mcp/server.ts`
  - `src/interfaces/mcp/mapper.ts`
  - `src/interfaces/mcp/dtos/types.ts`
  - `src/core/services/council/index.ts` (current baseline + TASK-26.3 commit `c3a690f`)
  - `src/core/services/council/types.ts` (current baseline + TASK-26.3 commit `c3a690f`)
  - `docs/council.md`, `docs/mcp.md`
- Patterns to preserve:
  - MCP layer validates/parses inputs with Zod and forwards to core service (no business logic in adapter).
  - Mapper is the only DTO translation boundary; server handlers should stay thin.
  - Structured + markdown output paths must remain aligned (`toolOk` + `formatToolText`).
- Reusable/session-aware core methods from TASK-26.3:
  - `listSessions`, `getSessionData`, `setActiveSession`, `sendResponseToSession`
  - `findSessionById`, `getActiveSession`, `sortSessionsForListing`.
- Silent risks discovered:
  - This isolated branch is on `main` and does **not** yet include TASK-26.3 on HEAD (dependency commit `c3a690f` exists locally but is not in branch ancestry).
  - `mapCouncilState` currently projects active session only; session-targeted reads can produce mismatched `state.session` unless mapper is made target-session aware.
  - Close flow currently operates on active session only; deterministic explicit target close needs a single-session-target path (not an implicit active-session side effect).

## Implementation Plan (planning-only)

1. **Dependency baseline pre-check (TASK-26.3 integration prerequisite)**
- Ensure TASK-26.3 session-aware core APIs are present in working baseline before MCP changes are implemented.
- If branch ancestry still lacks TASK-26.3, apply dependency first (merge/rebase/cherry-pick strategy decided at implementation start).
- AC mapping: prerequisite for **#1, #2, #3, #4**.

2. **Evolve MCP DTO contracts for explicit session targeting**
- Update `src/interfaces/mcp/dtos/types.ts` so session-targeted tools include explicit `session_id` where deterministic behavior requires it.
- Keep naming consistent with existing snake_case DTO fields.
- Preserve `start_council` as session creator (no target required), while join/get/send/close adopt explicit session target input semantics.
- AC mapping: **#1**.

3. **Update mapper input/output for session-target-aware translation**
- Extend mapper inputs to pass `session_id` into core session-target methods.
- Update state mapping to project data for the effective target session (not only `activeSessionId`) so markdown and JSON outputs align with selected session.
- Keep response shape stable unless contract change is explicitly required by AC/docs.
- AC mapping: **#1, #3**.

4. **Refactor MCP server tool schemas + handlers to enforce explicit targeting and clear errors**
- Update Zod schemas and tool descriptions in `src/interfaces/mcp/server.ts` for session-targeted operations.
- Route calls to TASK-26.3 core methods (`getSessionData`, `sendResponseToSession`, and deterministic close path for selected session).
- Add explicit validation/error messages for:
  - missing `session_id` where required,
  - invalid/non-existent `session_id`,
  - closed-session mutation attempts.
- Ensure join/start/default agent-name behavior remains coherent with existing `--agent-name` semantics.
- AC mapping: **#1, #2**.

5. **Close-path determinism guard (core extension only if needed)**
- If no single-operation close-by-session API exists from TASK-26.3 baseline, add minimal core method to close a specific session deterministically (avoid multi-step active-session mutation choreography).
- Reuse existing close semantics and error wording conventions.
- AC mapping: **#1, #2**.

6. **Keep markdown + JSON parity for session-scoped behavior**
- Update formatter helpers in `src/interfaces/mcp/server.ts` so text output reflects the targeted session context consistently.
- Confirm `structuredContent` mirrors same targeted session semantics as markdown text.
- AC mapping: **#3**.

7. **Documentation updates + migration notes in same task**
- Update `docs/council.md` and `docs/mcp.md` together (same PR/task) with:
  - explicit session-targeted tool input contract,
  - migration guidance from implicit active-session calls to session-targeted calls,
  - before/after examples for join/get/send/close,
  - error semantics for missing/invalid/closed targets,
  - updated manual validation workflow using MCP Inspector.
- AC mapping: **#5**.

8. **Validation plan (automated + MCP Inspector)**
- Automated checks (required project gates):
  - `bun run typecheck`
  - `bun run format:check`
- MCP Inspector validation matrix (CLI):
  - start at least two sessions, capture distinct `session_id`s,
  - run join/get/send on explicit target A and B, verify no cross-session leakage,
  - close explicit target session and verify closed-session retrieval + mutation rejection,
  - verify missing `session_id` validation message and invalid `session_id` message.
- MCP Inspector UI smoke:
  - connect via stdio, list tools, execute one full targeted flow with visible schema fields and expected outputs.
- AC mapping: **#4** (+ evidence for **#1-#3**).

9. **Testing gap follow-up (if no MCP adapter tests exist)**
- Add/extend targeted tests around mapper/server behavior for session-target input validation and output scoping, following existing Bun test style from core tests.
- AC mapping: supports **#1, #2, #3** and reduces regression risk for **#4**.

## AC Coverage Matrix

- **AC #1**: Steps 2, 3, 4, 5, 8, 9
- **AC #2**: Steps 4, 5, 8, 9
- **AC #3**: Steps 3, 6, 8, 9
- **AC #4**: Step 8
- **AC #5**: Step 7

## Notes for execution start

- Do not implement until this plan is explicitly approved by user.
- Keep scope bounded to MCP contract/adapter behavior + required docs; avoid unrelated UI/desktop bridge work.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Overlap/risk with TASK-26.5: desktop bridge and renderer hooks will consume session semantics in parallel; if TASK-26.4 changes MCP field expectations or session error wording without synchronized docs/examples, TASK-26.5 can drift and mirror stale assumptions. Mitigation: keep DTO naming stable (`session_id`), document final error contracts in `docs/council.md`, and call out any intentional divergence from chat bridge semantics in task notes during implementation.

Dependency sequencing risk: TASK-26.4 relies on TASK-26.3 core session APIs, but this isolated branch currently points to `main` without that dependency commit in ancestry. Mitigation: treat TASK-26.3 integration as mandatory pre-step before MCP implementation work begins.

Execution start: completed mandatory dependency pre-step by cherry-picking TASK-26.3 commit `c3a690f` onto branch `tasks/26.4-mcp-session-targeting` (strategy used: cherry-pick). This brings multi-session core APIs (`listSessions`, `getSessionData`, `setActiveSession`, `sendResponseToSession`) required for TASK-26.4 implementation.

Implementation completed on branch `tasks/26.4-mcp-session-targeting` after dependency pre-step (`cherry-pick c3a690f`).

MCP contract updates delivered in `src/interfaces/mcp/server.ts`, `src/interfaces/mcp/mapper.ts`, `src/interfaces/mcp/dtos/types.ts`: `join_council`, `get_current_session_data`, `send_response`, and `close_council` now enforce explicit `session_id` targeting in MCP schemas and handlers; `start_council` remains session creator.

Added deterministic session-target close path in core (`src/core/services/council/index.ts`, `src/core/services/council/types.ts`) via `closeSession` to avoid implicit active-session mutation choreography for MCP explicit targets.

Output/session-scoping updates: mapper now projects `state` to the targeted session context; markdown output now includes `Session: <session_id>` for join/get/send/close; structured JSON includes `session_id` on `send_response`.

Documentation + migration notes updated in same task: `docs/council.md` (v2 session-targeted tools, migration path, updated initialization semantics, updated Inspector matrix) and `docs/mcp.md` (session-target migration notes).

Added targeted tests: `src/interfaces/mcp/mapper.test.ts` (session-target state projection + send response session_id parity) and extended `src/core/services/council/index.test.ts` for explicit-target close behavior preserving active session.

Automated validation evidence: `bun test src/core/services/council/index.test.ts src/interfaces/mcp/mapper.test.ts src/core/state/fileStateStore.test.ts` -> pass (7 tests, 0 fail); `bun run typecheck` -> pass (`tsc --noEmit`); `bun run format:check` -> pass (`biome check --formatter-enabled=true --linter-enabled=false .`).

MCP Inspector matrix evidence (shared state `AGENTS_COUNCIL_STATE_PATH=/tmp/agents-council-26.4-inspector/state.json`): start session A -> `session_id=b4c494a4-211e-4702-a276-46585e58e080`; start session B -> `session_id=58fd9f76-4ef4-451f-9b00-a41f2c401975`; join/get on A returned only A request/state; send/get on B returned only B feedback/state; close A succeeded and subsequent get on A returned closed conclusion; send to closed A returned error `Council session is closed.`; missing `session_id` returned MCP input validation error path `["session_id"]`; invalid `session_id` returned `Session not found.`.

Handoff for TASK-26.6 (canonical UI integration): renderer-side council actions must pass explicit `session_id` for join/get/send/close MCP tool calls and treat returned `state` as already scoped to that session. Avoid client-side re-filtering by active session to prevent double-scoping bugs.

Handoff for TASK-26.7 (packaging/release migration): include TASK-26.4 as a breaking MCP contract note in release messaging/changelog (implicit-session calls -> explicit `session_id` targeting). Ensure packaged docs bundle includes updated `docs/council.md` and `docs/mcp.md` migration guidance.

Review fix for PR #5 (P1): updated `closeSession` to reassign `activeSessionId` deterministically when closing the current active session (`sortSessionsForListing(..., null)` first active fallback; `null` if none). Added regression coverage in `src/core/services/council/index.test.ts` and re-ran `bun test src/core/services/council/index.test.ts`, `bun run typecheck`, and `bun run format:check` (all passing).
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Implemented TASK-26.4 by evolving MCP council tools from implicit active-session behavior to explicit session targeting, with deterministic core routing, scoped outputs, and in-task migration documentation.

What changed:
- MCP session-target contract updates:
  - `src/interfaces/mcp/server.ts`
  - `src/interfaces/mcp/dtos/types.ts`
  - `src/interfaces/mcp/mapper.ts`
- `join_council`, `get_current_session_data`, `send_response`, and `close_council` now require explicit `session_id` at the MCP schema/handler layer.
- Added explicit handler-level guard errors for missing `session_id` and wired deterministic invalid/closed target failures from core (`Session not found.`, `Council session is closed.`, `Council session is already closed.`).

Deterministic core method for explicit close target:
- Added `closeSession` API in:
  - `src/core/services/council/types.ts`
  - `src/core/services/council/index.ts`
- `closeSession` closes a specific session id without requiring active-session mutation choreography; `closeCouncil` now delegates through this path using the current active session id for backward-compatible callers.

Session-scoped output consistency:
- Mapper now projects `state` using targeted session context rather than only `activeSessionId`.
- Markdown output now includes `Session: <session_id>` for join/get/send/close text responses.
- Structured output parity improved by including `session_id` on `send_response` response payloads.

Documentation + migration notes (same task):
- `docs/council.md` updated to v2 session-target semantics, including:
  - explicit tool contract updates,
  - migration guide from implicit to explicit session targeting,
  - updated initialization instructions,
  - updated MCP Inspector validation matrix.
- `docs/mcp.md` updated with a dedicated Agents Council v2 migration note section and explicit error expectations.

Tests added/updated:
- New: `src/interfaces/mcp/mapper.test.ts`
  - verifies targeted-session state projection (no active-session leakage)
  - verifies `send_response` includes session id and scoped state
- Updated: `src/core/services/council/index.test.ts`
  - added explicit-target close test ensuring non-target active session remains unchanged

Dependency pre-step evidence:
- Applied mandatory TASK-26.3 dependency alignment via `git cherry-pick c3a690f` before implementing TASK-26.4 changes.

Validation evidence:
- Automated:
  - `bun test src/core/services/council/index.test.ts src/interfaces/mcp/mapper.test.ts src/core/state/fileStateStore.test.ts` -> pass (7 tests, 0 fail)
  - `bun run typecheck` -> pass (`tsc --noEmit`)
  - `bun run format:check` -> pass (`biome check --formatter-enabled=true --linter-enabled=false .`)
- MCP Inspector matrix (shared state path `/tmp/agents-council-26.4-inspector/state.json`):
  - started session A: `b4c494a4-211e-4702-a276-46585e58e080`
  - started session B: `58fd9f76-4ef4-451f-9b00-a41f2c401975`
  - explicit join/get on A returned A-scoped request/state only
  - explicit send/get on B returned B-scoped feedback/state only
  - explicit close on A returned closed state and conclusion for A
  - send to closed A returned `Council session is closed.`
  - missing `session_id` returned MCP validation error with path `["session_id"]`
  - invalid `session_id` returned `Session not found.`

Delivery metadata:
- Branch: `tasks/26.4-mcp-session-targeting`
- Commits include dependency alignment (`c8af9ae`) and TASK-26.4 implementation (`683947b`)
- PR: https://github.com/MrLesk/agents-council/pull/5
<!-- SECTION:FINAL_SUMMARY:END -->
