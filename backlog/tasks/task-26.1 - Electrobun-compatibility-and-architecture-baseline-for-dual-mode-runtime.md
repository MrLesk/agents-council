---
id: TASK-26.1
title: Electrobun compatibility and architecture baseline for dual-mode runtime
status: Done
assignee:
  - codex
created_date: '2026-02-21 21:11'
updated_date: '2026-02-21 23:03'
labels:
  - electrobun
  - architecture
  - week-1
milestone: m-4
dependencies: []
references:
  - src/cli/index.ts
  - scripts/cli.cjs
  - .github/workflows/release.yml
  - Design Council Hall Interface/src/app/components/CouncilHall.tsx
documentation:
  - docs/electrobun.md
  - docs/electrobun/guides/cross-platform-development.md
  - docs/electrobun/apis/cli/build-configuration.md
  - docs/electrobun-architecture-baseline.md
parent_task_id: TASK-26
priority: high
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Establish and document the concrete runtime architecture for Electrobun in this repo, including mode detection, process boundaries, and platform constraints that impact desktop-launch vs terminal-CLI behavior.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Architecture decision record defines desktop mode, CLI mode, and MCP mode lifecycle boundaries for macOS/Windows/Linux.
- [x] #2 Known compatibility issues in the incoming design bundle are enumerated with explicit remediation decisions.
- [x] #3 Mode-detection strategy is specified with platform-specific behavior and failure handling (including Windows console constraints).
- [x] #4 The task output includes an approved implementation sequence for downstream subtasks without unresolved technical decisions.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
## Implementation Plan (Architecture Baseline Only, No Code Changes Yet)

### 1) Author architecture decision record for dual-mode runtime (AC #1)
- Create a single baseline document at `docs/electrobun-architecture-baseline.md` as the source of truth for runtime boundaries.
- Define and lock three runtime modes:
  - **Desktop mode**: direct app launch opens the desktop Council interface.
  - **CLI mode**: terminal-invoked command path for `--help`, `--version`, and command dispatch.
  - **MCP mode**: `council mcp` runs stdio MCP server behavior compatible with current contract expectations.
- Document process boundaries and ownership:
  - Electrobun launcher + Bun runtime process responsibilities.
  - Desktop renderer boundary and bridge boundary (no Bun.serve HTTP/WebSocket dependency in target architecture).
  - Shared core state/service layer reuse across desktop + CLI + MCP paths.
- Include lifecycle tables for macOS, Windows, and Linux (startup trigger, runtime loop, shutdown behavior, error surface).
- Lock platform renderer decision baseline for downstream implementation: macOS/Windows default native renderer; Linux default bundled CEF for reliability.

### 2) Produce explicit compatibility inventory and remediation decisions for incoming design bundle (AC #2)
- Add a compatibility section in the baseline doc with a blocker matrix: **Issue -> Impact -> Remediation decision -> Owning downstream task**.
- Enumerate known blockers discovered in `Design Council Hall Interface` and lock decisions now:
  - `figma:asset/*` imports are non-standard and must be replaced with repository-managed assets before production runtime use (owner: TASK-26.6).
  - Bundle ships mock session/message logic (`setTimeout` simulation) and must be replaced with real council/session data plumbing (owner: TASK-26.6, depends on TASK-26.3 + TASK-26.5).
  - Bundle dependency graph (Vite + React 18 + broad Radix stack + `motion`/`sonner`/`lucide-react`) diverges from current app dependencies and must be reduced to required production subset only (owner: TASK-26.6).
  - Typography/assets depend on remote font imports; baseline decision is to define a deterministic desktop-safe font strategy during UI adoption (owner: TASK-26.6).
  - Existing UI transport is HTTP+WebSocket via Bun.serve; target desktop runtime requires bridge-based transport semantics (owner: TASK-26.5).
- Mark each item as "decision made" so downstream tasks have no unresolved architectural blockers.

### 3) Specify deterministic mode detection + failure handling strategy (AC #3)
- Record a deterministic mode-selection algorithm for implementation in TASK-26.2:
  - Parse command arguments first; recognized CLI intents (`mcp`, `chat`, `--help`, `--version`) route to CLI/MCP command path.
  - No command arguments route to desktop-default launch path.
  - `chat` remains a compatibility alias that opens/focuses desktop UI behavior (not legacy Bun.serve chat).
- Record platform-specific behavior and failure semantics:
  - **Windows**: stable/canary GUI launch has no console by default; CLI path must ensure console attachment behavior for terminal use (including `ELECTROBUN_CONSOLE` policy).
  - **macOS/Linux**: console output available from terminal invocation; desktop launch remains UI-first.
  - Unknown commands in CLI context return usage + non-zero exit.
  - Startup/dispatch failures must return actionable errors with consistent non-zero exit behavior for CLI/MCP paths.

### 4) Lock downstream implementation sequence and gates (AC #4)
- Publish and freeze the downstream sequence in TASK-26.1 output:
  1. **Gate A (this task)**: architecture baseline + compatibility decisions approved.
  2. **Wave 1 (parallel)**: TASK-26.2 (Electrobun scaffold/mode entrypoints) and TASK-26.3 (multi-session core state/service).
  3. **Wave 2**: TASK-26.4 (session-targeted MCP contract) after TASK-26.3.
  4. **Wave 3**: TASK-26.5 (desktop bridge + live updates) after TASK-26.2 + TASK-26.3.
  5. **Wave 4**: TASK-26.6 (canonical UI adoption in desktop renderer) after TASK-26.5 (+ TASK-26.3 session model readiness).
  6. **Wave 5**: TASK-26.7 (CI/release/npm migration for desktop+CLI artifacts) after TASK-26.2 + TASK-26.4.
- Include handoff checkpoints for each wave (runtime parity, schema migration safety, MCP migration notes, bridge/live-update parity, UI parity tracker update, cross-platform packaging sanity).

### 5) Review and approval checkpoint (stop condition)
- Present architecture baseline summary + AC mapping to TPM.
- **Stop before implementation** and wait for explicit approval to begin code/document edits beyond planning metadata.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
L2 context-hunter classification: architecture-impacting and cross-module/cross-platform (CLI entrypoint + MCP server + chat transport + release pipeline + design-bundle integration), so full discovery was completed before planning.

Discovery brief: reviewed task references (`src/cli/index.ts`, `scripts/cli.cjs`, `.github/workflows/release.yml`, `Design Council Hall Interface/src/app/components/CouncilHall.tsx`), parent/subtask dependencies (TASK-26 through TASK-26.7), and required docs (`README.md`, `plan.md`, `docs/council.md`, `docs/bun.md`, `docs/mcp.md`, Electrobun architecture/cross-platform/build docs).

Key findings/risks for downstream tasks: current runtime is Bun CLI + Bun.serve web chat; design bundle currently depends on non-standard asset imports and mock UI state; Windows CLI parity needs explicit console-attachment policy; Linux distribution should default to bundled CEF for reliability; release workflow is currently Bun-compile optional-dependency packaging and will require coordinated migration in TASK-26.7 after runtime/MCP decisions are finalized.

TPM approval received; beginning TASK-26.1 implementation on isolated branch `tasks/26.1-electrobun-architecture-baseline`. Scope limited to architecture baseline deliverable (no runtime code changes).

Implemented baseline ADR at `docs/electrobun-architecture-baseline.md` covering runtime mode boundaries, process boundaries, per-platform lifecycle constraints, design-bundle compatibility remediation matrix, deterministic mode detection/failure policy (including Windows console constraints), and locked downstream execution sequence.

Verification evidence (isolated workspace `../agents-council-copies/agents-council-26.1`): `bun run typecheck` -> pass (`tsc --noEmit`), `bun run format:check` -> pass (`biome check ... Checked 34 files ... No fixes applied`).

Committed documentation change as `842a461` on branch `tasks/26.1-electrobun-architecture-baseline` and pushed to GitHub remote.

Opened PR: https://github.com/MrLesk/agents-council/pull/2 with required title `TASK-26.1 - Electrobun compatibility and architecture baseline for dual-mode runtime`.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Implemented TASK-26.1 by adding the architecture baseline ADR at `docs/electrobun-architecture-baseline.md`.

What changed:
- Defined and locked dual-mode runtime architecture boundaries for Desktop, CLI, and MCP execution paths.
- Documented process boundaries between launcher/runtime, core domain layer, MCP adapter, and future desktop bridge path.
- Specified per-platform lifecycle constraints for macOS, Windows, and Linux, including renderer baseline decisions.
- Added a design-bundle compatibility inventory with explicit remediation decisions and downstream ownership mapping.
- Locked deterministic mode-selection strategy and failure-handling policy, including Windows console constraints.
- Captured approved downstream task sequence and dependency gates for TASK-26.2 through TASK-26.7.

Verification evidence:
- `bun run typecheck` -> passed (`tsc --noEmit`).
- `bun run format:check` -> passed (`biome check --formatter-enabled=true --linter-enabled=false .`; output: `Checked 34 files ... No fixes applied`).

Delivery metadata:
- Commit: `842a461`.
- Branch: `tasks/26.1-electrobun-architecture-baseline`.
- PR: https://github.com/MrLesk/agents-council/pull/2
<!-- SECTION:FINAL_SUMMARY:END -->
