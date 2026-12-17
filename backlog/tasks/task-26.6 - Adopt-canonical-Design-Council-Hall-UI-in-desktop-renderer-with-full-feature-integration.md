---
id: TASK-26.6
title: >-
  Adopt canonical Design Council Hall UI in desktop renderer with full feature
  integration
status: Done
assignee:
  - '@codex'
created_date: '2026-02-21 21:11'
updated_date: '2026-02-22 12:32'
labels:
  - ui
  - desktop
  - design-system
  - week-5
milestone: m-4
dependencies:
  - TASK-26.5
  - TASK-26.3
references:
  - Design Council Hall Interface/src/app/components/CouncilSidebar.tsx
  - Design Council Hall Interface/src/app/components/CouncilHall.tsx
  - Design Council Hall Interface/src/app/components/MessageBubble.tsx
  - src/interfaces/chat/ui/pages/Hall.tsx
  - src/interfaces/chat/ui/components/Settings.tsx
documentation:
  - docs/ui-spec.md
  - docs/ui-implementation-progress.md
parent_task_id: TASK-26
priority: high
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Replace the current production chat UI implementation with the canonical "Design Council Hall Interface" structure and visuals, adapted for repository compatibility and fully wired to real council/summon workflows.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Desktop renderer uses canonical two-pane sidebar + hall layout aligned with `docs/ui-spec.md`.
- [x] #2 UI supports real session selection/listing, message rendering, composer behavior, and council closure flows.
- [x] #3 Summon modal and settings integrate model/reasoning controls and version visibility from current production capabilities.
- [x] #4 Design-bundle compatibility blockers (including non-standard asset imports) are resolved without introducing broken runtime references.
- [x] #5 Parity tracker in `docs/ui-implementation-progress.md` is updated to reflect implemented status for touched areas.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
## L2 Context Brief (context-hunter)

- Complexity classification: **L2** (cross-module desktop renderer integration across canonical UI components, chat UI state/hooks, desktop bridge/runtime RPC, and multi-session core surfaces).
- Analogous files and artifacts reviewed:
  - Canonical design bundle:
    - `Design Council Hall Interface/src/app/App.tsx`
    - `Design Council Hall Interface/src/app/components/CouncilSidebar.tsx`
    - `Design Council Hall Interface/src/app/components/CouncilHall.tsx`
    - `Design Council Hall Interface/src/app/components/MessageBubble.tsx`
    - `Design Council Hall Interface/src/styles/custom.css`
    - `Design Council Hall Interface/src/styles/fonts.css`
    - `Design Council Hall Interface/src/styles/index.css`
    - `Design Council Hall Interface/src/styles/theme.css`
  - Current production renderer:
    - `src/interfaces/chat/ui/app.tsx`
    - `src/interfaces/chat/ui/pages/Hall.tsx`
    - `src/interfaces/chat/ui/components/Settings.tsx`
    - `src/interfaces/chat/ui/hooks/useCouncil.ts`
    - `src/interfaces/chat/ui/api.ts`
    - `src/interfaces/chat/ui/types.ts`
    - `src/interfaces/chat/ui/styles.css`
    - `src/interfaces/chat/ui/index.html`
  - Desktop bridge/runtime surfaces from TASK-26.5 commit (`faaaecd`) and dependencies (`e7b2ec9`, `19bb231`):
    - `src/interfaces/chat/bridge/contract.ts`
    - `src/interfaces/chat/bridge/actions.ts`
    - `desktop/bun/index.ts`
    - `desktop/views/council/index.ts`
    - bridge-enabled variants of `src/interfaces/chat/ui/api.ts` and `src/interfaces/chat/ui/hooks/useCouncil.ts`
  - Specification/docs:
    - `docs/ui-spec.md`
    - `docs/ui-implementation-progress.md`
    - `README.md`
    - `docs/council.md`
- Existing patterns to preserve:
  - Keep core council logic in service/state layers; UI transport goes through typed adapter APIs (not direct core calls from React components).
  - Preserve existing summon/settings behavior and actionable error messaging semantics.
  - Keep UI state orchestration centralized in `useCouncil` with presentational components receiving explicit props.
- Silent conventions/risks discovered:
  - This isolated workspace branch currently lacks TASK-26.2/26.3/26.5 files in the working tree (desktop bridge/runtime and multi-session core APIs absent on-disk), despite dependency tasks being marked done.
  - Current UI DTO/state model is active-session-only (`state.session`, no session list/switch APIs), which cannot satisfy canonical sidebar session chronicle interactions without bridge/state-surface extension.
  - Canonical bundle contains non-repo-compatible imports and tooling assumptions (`figma:asset/*`, Tailwind/TW-animate pipeline, `clsx`/`tailwind-merge`, `motion/react`, `sonner`) that require explicit remediation.

## Request Completeness Check

Missing concerns that must be handled explicitly during implementation:
- **Dependency alignment gate**: integrate TASK-26.2 + TASK-26.3 + TASK-26.5 outputs into this branch before UI porting.
- **Session surface gap**: add bridge/UI APIs for session listing/selection and session-scoped data retrieval; current active-session contract is insufficient for sidebar chronicle parity.
- **Build/runtime compatibility**: canonical component imports/styles must be adapted so no unresolved asset paths or unsupported build directives remain.

## Implementation Plan (planning only)

1. **Dependency alignment preflight (blocking gate)**
- Align branch to completed dependency outputs before editing UI:
  - TASK-26.2 Electrobun scaffold/desktop entrypoints (`e7b2ec9`)
  - TASK-26.3 multi-session core service/state (`19bb231`)
  - TASK-26.5 desktop bridge transport (`faaaecd`)
- Verify presence of: `electrobun.config.ts`, `desktop/bun/index.ts`, `desktop/views/council/index.ts`, `src/interfaces/chat/bridge/*`, and multi-session council service methods.

2. **Define renderer session view-model contract for canonical sidebar/hall**
- Extend UI-facing types/hooks to represent:
  - session chronicle collection (active + closed)
  - selected/active session identity
  - session-scoped request/feedback/pending participants
- Keep existing `Hall` action ergonomics while introducing explicit session-selection capability required by canonical `CouncilSidebar`.

3. **Bridge/API extension for multi-session interactions (UI-facing only)**
- Extend desktop bridge + UI API adapter with session operations required by canonical IA:
  - list sessions
  - get session data by session id
  - set active session
- Keep changes transport-local and backward-compatible with current action methods to avoid unnecessary churn in TASK-26.5 behavior.

4. **Port canonical shell architecture into production renderer**
- Replace single-column hall composition with canonical two-pane structure:
  - `CouncilSidebar` (session chronicle, spawn action, archive section)
  - `CouncilHall` (header, stream, composer, summon entry)
- Implement canonical component boundaries in `src/interfaces/chat/ui` so production UI structure mirrors `docs/ui-spec.md`.

5. **Session lifecycle parity in UI interactions**
- Wire sidebar session list + active marker to real session data.
- Wire session spawn CTA to real council-start flow and immediate active selection.
- Wire session switching to bridge session-target APIs and refresh hall context deterministically.
- Preserve archive placeholder behavior unless active archive retrieval is already supported.

6. **Message rendering/composer/close-flow parity**
- Normalize renderer message contract to canonical bubble semantics (`text`, `code`, `system`) and agent-specific treatment.
- Ensure composer behavior parity (Enter send, Shift+Enter newline) and maintain close-council flow with actionable states.
- Keep pending/typing behaviors compatible with existing summon + live updates.

7. **Summon + settings integration parity with current production capabilities**
- Preserve and surface:
  - summon agent modal/entry from hall header
  - per-agent model selection
  - reasoning effort selection when supported
  - visible CLI version hints (`claude_code_version`, `codex_cli_version`)
- Keep existing `Settings` integration reachable and compatible with canonical layout.

8. **Design-bundle compatibility remediation (explicit)**
- Resolve non-standard asset/tooling blockers before final integration:
  - Replace `figma:asset/*` imports with repo-managed renderer assets.
  - Remove/replace unresolved helper/tooling assumptions (`clsx` + `tailwind-merge`, `@` aliases) in production path as needed.
  - Choose one compatibility path and apply consistently:
    - either add minimal required deps/build support for canonical runtime needs, or
    - adapt canonical components to existing project styling/runtime stack without introducing broken class/runtime references.
- Ensure `src/interfaces/chat/ui/index.html` + desktop view loading path reference only valid local assets.

9. **Parity tracker updates (required deliverable)**
- Update `docs/ui-implementation-progress.md` rows for all touched areas after implementation:
  - App shell
  - Session navigation
  - Session creation CTA
  - Hall header
  - Message rendering
  - Composer behavior
  - Summon modal UX
  - Visual token system
  - Motion/feedback
- Move status from `Missing/Partial` to accurate post-implementation state with concise notes.

10. **Validation and completion evidence**
- Run required project checks:
  - `bun run typecheck`
  - `bun run format:check`
- Add focused validation for:
  - desktop renderer boot with canonical layout
  - session spawn/switch/list behavior
  - summon + settings controls and version visibility
  - live update behavior under bridge state-change events

## Acceptance Criteria Mapping

- **AC #1** (canonical two-pane sidebar + hall layout) -> Steps 4, 8, 10
- **AC #2** (real session selection/listing, message rendering, composer, closure) -> Steps 2, 3, 5, 6, 10
- **AC #3** (summon + settings model/reasoning controls + version visibility) -> Steps 7, 10
- **AC #4** (design-bundle compatibility blockers resolved) -> Steps 1, 8, 10
- **AC #5** (parity tracker updated) -> Step 9

## Execution Constraints

- Do not implement until user approves plan.
- Keep scope bounded to TASK-26.6 UI integration + required parity documentation updates; do not absorb CI/release packaging ownership from TASK-26.7.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Overlap/risk with TASK-26.7: packaging/release automation may concurrently evolve Electrobun copy/asset expectations while TASK-26.6 changes renderer structure. Mitigation for TASK-26.6: preserve stable desktop view entrypoint contract (`desktop/views/council/index.ts` + `views://council/index.html`) and keep UI assets referenced through deterministic paths so TASK-26.7 can package artifacts without path churn.

Release sequencing risk: TASK-26.7 should avoid final public release cut until TASK-26.6 canonical UI integration is merged and smoke-validated; otherwise desktop artifacts could ship with partial/non-canonical UI parity.

Coordination risk on dependency alignment: because this isolated workspace currently lacks on-disk outputs from TASK-26.2/26.3/26.5, TASK-26.6 implementation must first align to those commits to avoid implementing against stale web-transport/single-session assumptions.

Dependency alignment checkpoint completed before implementation in isolated branch `tasks/26.6-canonical-ui-desktop-integration`.

Applied prerequisite commits:
- TASK-26.2: `e7b2ec9` -> cherry-picked as `208ce1d`
- TASK-26.3: `19bb231` -> cherry-picked as `debe703`
- TASK-26.5: `faaaecd` -> cherry-picked as `7844393`

Implementation of TASK-26.6 starts from this aligned baseline.

Implementation completed on branch `tasks/26.6-canonical-ui-desktop-integration` in commit `4e45030`.

Bridge/session chronicle integration:
- Added session chronicle bridge APIs (`listSessions`, `setActiveSession`) across desktop runtime bridge contract, Electrobun RPC handlers, and HTTP fallback routes.
- Extended UI API + `useCouncil` to load chronicle metadata, track active session id, and switch sessions through bridge-backed operations.
- Added session chronicle test coverage in `src/interfaces/chat/bridge/actions.test.ts` (spawn/list/select + existing messaging/close + summon/settings + live-update assertions).

Canonical UI adoption:
- Replaced single-column Hall rendering with canonical two-pane desktop structure via new components:
  - `src/interfaces/chat/ui/components/CouncilSidebar.tsx`
  - `src/interfaces/chat/ui/components/CouncilHall.tsx`
  - `src/interfaces/chat/ui/components/MessageBubble.tsx`
- Reworked `src/interfaces/chat/ui/pages/Hall.tsx` orchestration to wire real session spawn/select/send/close flows and summon/settings modals.
- Updated `src/interfaces/chat/ui/styles.css` with canonical shell/sidebar/hall styling and canonical typography pair (`Cinzel` + `Lato`).

Design-bundle compatibility remediation applied:
- Avoided non-repo runtime blockers from design bundle (`figma:asset/*`, Tailwind/motion-only assumptions, helper alias assumptions) by implementing repository-compatible React/CSS components and keeping runtime references local/stable.

Parity tracker updates:
- Updated `docs/ui-implementation-progress.md` statuses/notes for all touched rows to reflect current implementation state.

Verification evidence:
- `bun test src/interfaces/chat/bridge/actions.test.ts` -> pass (3 tests)
- `bun run desktop:build` -> pass
- `bun run build` -> pass
- `COUNCIL_DESKTOP_COMMAND=/usr/bin/true ./dist/council` -> pass
- `COUNCIL_DESKTOP_COMMAND=/usr/bin/true ./dist/council chat` -> pass
- `./dist/council --help` -> pass
- `./dist/council --version` -> pass (`0.4.0`)
- `bun run typecheck` -> pass
- `bun run format:check` -> pass

PR opened:
- https://github.com/MrLesk/agents-council/pull/8

Residual risk note for TASK-26.7 packaging:
- Desktop build emits generated artifacts under `build/` that should stay excluded from source-format/lint scopes during CI packaging jobs.
- Packaging should continue targeting stable renderer entrypoints (`desktop/views/council/index.ts`, `views/council/index.html`, copied `src/interfaces/chat/ui/styles.css`) and avoid hard-coded assumptions about transient intermediate build outputs.

Review-fix follow-up for PR #8 applied in commit `34149de`:
- P1 desktop startup outside source checkout: `src/cli/desktopLauncher.ts` now resolves bundled desktop runtime candidates (adjacent executable/app bundle) before falling back to source-checkout `bun run desktop:dev`, preventing immediate hard-failure in non-checkout environments when bundled runtime artifacts are present.
- P2 setActiveSession race: `src/interfaces/chat/bridge/actions.ts` now builds `setActiveSessionAction` response from the same `setActiveSession` update result/state snapshot (single transaction view), removing update-then-separate-read race.

Verification rerun after fixes:
- `bun test src/interfaces/chat/bridge/actions.test.ts` -> pass
- `bun run typecheck` -> pass
- `bun run format:check` -> pass
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Completed TASK-26.6 by adopting the canonical Council Sidebar + Council Hall desktop renderer structure and wiring it to real multi-session council operations through the desktop bridge.

What changed:
- Added compatible session chronicle APIs across bridge layers:
  - `src/interfaces/chat/bridge/contract.ts`
  - `src/interfaces/chat/bridge/actions.ts`
  - `desktop/bun/index.ts`
  - `desktop/views/council/index.ts`
  - `src/interfaces/chat/server.ts`
  - `src/interfaces/chat/ui/api.ts`
  - `src/interfaces/chat/ui/hooks/useCouncil.ts`
  - `src/interfaces/chat/ui/types.ts`
- Added/ported canonical UI component boundaries in production renderer:
  - `src/interfaces/chat/ui/components/CouncilSidebar.tsx`
  - `src/interfaces/chat/ui/components/CouncilHall.tsx`
  - `src/interfaces/chat/ui/components/MessageBubble.tsx`
  - Refactored `src/interfaces/chat/ui/pages/Hall.tsx` to use canonical two-pane shell with real spawn/select/send/close/summon/settings integration.
- Resolved design-bundle compatibility blockers by replacing non-standard/runtime-incompatible design-bundle assumptions (for example `figma:asset/*` and toolchain-only imports) with repository-compatible React/CSS implementation.
- Updated visual system and parity documentation:
  - `src/interfaces/chat/ui/styles.css` (canonical shell/hall styling + `Cinzel` + `Lato` typography)
  - `docs/ui-implementation-progress.md` parity matrix/status notes.
- Extended focused verification coverage:
  - `src/interfaces/chat/bridge/actions.test.ts` now validates session chronicle spawn/list/select flows in addition to existing messaging/close, summon/settings, and live-update scenarios.

Verification run:
- `bun test src/interfaces/chat/bridge/actions.test.ts` -> pass (3 tests)
- `bun run desktop:build` -> pass
- `bun run build` -> pass
- `COUNCIL_DESKTOP_COMMAND=/usr/bin/true ./dist/council` -> pass
- `COUNCIL_DESKTOP_COMMAND=/usr/bin/true ./dist/council chat` -> pass
- `./dist/council --help` -> pass
- `./dist/council --version` -> pass (`0.4.0`)
- `bun run typecheck` -> pass
- `bun run format:check` -> pass

Delivery metadata:
- Branch: `tasks/26.6-canonical-ui-desktop-integration`
- Commit: `4e45030`
- PR: https://github.com/MrLesk/agents-council/pull/8
<!-- SECTION:FINAL_SUMMARY:END -->
