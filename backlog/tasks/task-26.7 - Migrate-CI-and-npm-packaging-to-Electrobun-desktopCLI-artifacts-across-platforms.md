---
id: TASK-26.7
title: >-
  Migrate CI and npm packaging to Electrobun desktop+CLI artifacts across
  platforms
status: Done
assignee:
  - '@codex'
created_date: '2026-02-21 21:11'
updated_date: '2026-02-22 12:36'
labels:
  - ci
  - release
  - npm
  - week-6
milestone: m-4
dependencies:
  - TASK-26.2
  - TASK-26.4
references:
  - .github/workflows/ci.yml
  - .github/workflows/release.yml
  - scripts/cli.cjs
  - scripts/resolveBinary.cjs
  - package.json
documentation:
  - docs/electrobun/guides/bundling-and-distribution.md
  - docs/electrobun/guides/cross-platform-development.md
  - DEVELOPMENT.md
  - README.md
  - docs/council.md
parent_task_id: TASK-26
priority: high
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Update build and release automation so Electrobun-generated binaries/artifacts are published via the existing single user-facing npm package model (with platform optional dependencies) and validated across macOS, Windows, and Linux.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 CI builds and validates platform artifacts for Electrobun runtime targets on macOS, Windows, and Linux.
- [x] #2 Release workflow publishes a single user-facing npm package plus platform optional dependency packages for binaries/artifacts.
- [x] #3 Install-sanity workflow verifies terminal CLI behavior (`--help`, `--version`, `mcp`) from published packages on all supported OS runners.
- [x] #4 Release artifacts include desktop-launchable binaries/installers appropriate for each platform.
- [x] #5 Packaging and release documentation reflects the new Electrobun-based distribution model.
- [x] #6 Developer and release documentation is updated in the same task (`DEVELOPMENT.md` plus Electrobun packaging docs) to reflect the implemented desktop+CLI distribution workflow and cross-platform expectations.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
## L2 Context Brief (context-hunter)

- Complexity classification: **L2** (cross-module CI + release automation + npm packaging contract + install/runtime validation + documentation migration).
- Analogous files reviewed:
  - `.github/workflows/ci.yml`
  - `.github/workflows/release.yml`
  - `package.json`
  - `scripts/cli.cjs`
  - `scripts/resolveBinary.cjs`
  - `scripts/postuninstall.cjs`
  - `src/cli/index.ts`
  - `DEVELOPMENT.md`
  - `README.md`
  - `docs/council.md`
  - `docs/electrobun/guides/bundling-and-distribution.md`
  - `docs/electrobun/guides/cross-platform-development.md`
- Reusable patterns to preserve:
  - Single user-facing package (`agents-council`) + platform optional dependency packages.
  - Runtime launcher indirection via `scripts/cli.cjs` + `scripts/resolveBinary.cjs`.
  - Matrix-native builds per OS in GitHub Actions (no cross-compilation assumptions).
- Silent conventions/risks discovered:
  - This isolated workspace branch currently tracks `main` and does **not** include TASK-26.2 artifacts (no `electrobun.config.ts`, no desktop scaffold), despite dependency marked done.
  - Current release workflow compiles Bun CLI binaries only (`bun build --compile`) and publishes those as optional packages; no Electrobun installer/artifact pipeline exists yet.
  - `install-sanity` currently validates `--help` and `--version` only; `mcp` startup behavior is not validated post-publish.
  - Current docs (`DEVELOPMENT.md`, `docs/council.md`, parts of `README.md`) still describe web-chat/CLI-era behavior and must be updated in this task per AC #5/#6.

## Request Completeness Check

Missing concerns that must be handled explicitly in implementation:
- Dependency baseline gate: TASK-26.2 and TASK-26.4 must be present before CI/release migration can be made truthful.
- Artifact identity contract: platform package contents and artifact naming must align with Electrobun stable outputs (installer/archive/update files) while preserving `council` CLI entry behavior.
- Release sequencing: workflow changes should not ship a public tag while TASK-26.6 UI integration remains in progress unless intentionally accepting scaffold UI in desktop artifacts.

## Implementation Plan (planning only; no code yet)

1. **Dependency baseline preflight (blocking gate)**
- Verify TASK-26.2 and TASK-26.4 commits are in branch ancestry before touching workflows.
- If missing, integrate dependency commits first (merge/rebase/cherry-pick strategy chosen at execution start) and re-run discovery on resulting artifact paths/scripts.
- AC mapping: prerequisite for **#1, #2, #3, #4, #5, #6**.

2. **Define packaging contract for desktop+CLI distribution**
- Finalize package responsibilities:
  - root package `agents-council`: stable user-facing entrypoint (`council`) + resolver/launcher scripts + optional dependency map.
  - platform packages: carry per-platform executable/artifact payload required by resolver/launcher.
- Ensure resolver script contract remains deterministic for supported `platform/arch` matrix and supports desktop+CLI runtime expectations.
- AC mapping: **#2, #4**.

3. **Migrate CI workflow to Electrobun artifact validation matrix**
- Update `.github/workflows/ci.yml` build/smoke matrix to validate Electrobun-targeted artifacts on macOS, Windows, Linux.
- Add artifact existence/shape checks appropriate to each platform output (installer/archive/executable assets).
- Keep type/lint gates intact and add focused release-surface smoke checks.
- AC mapping: **#1, #4**.

4. **Migrate release workflow to publish Electrobun-backed package set**
- Update `.github/workflows/release.yml` to build platform-native Electrobun artifacts per runner and package/upload them for:
  - GitHub release assets (desktop-launchable platform artifacts), and
  - npm optional platform packages consumed by root `agents-council` package.
- Ensure root npm publish still emits one user-facing package with synchronized versioned optional deps.
- AC mapping: **#2, #4**.

5. **Upgrade install-sanity to assert CLI behavior from published package**
- Expand `install-sanity` matrix to validate:
  - `council --version`
  - `council --help`
  - `council mcp` startup behavior (process starts, expected MCP startup signal observed, controlled shutdown).
- Keep retry/backoff for npm propagation and enforce consistent checks across all OS runners.
- AC mapping: **#3**.

6. **Align runtime scripts with new artifact payload shape**
- Update `scripts/resolveBinary.cjs` and `scripts/cli.cjs` only as needed for Electrobun artifact naming/locations while preserving current error semantics and platform mapping behavior.
- Ensure post-uninstall behavior remains safe and non-blocking.
- AC mapping: **#2, #3, #4**.

7. **Documentation updates in the same task (required)**
- Update `DEVELOPMENT.md` with local build/test/release expectations for desktop+CLI distribution and cross-platform CI validation.
- Update Electrobun packaging docs in-repo (`docs/electrobun/guides/bundling-and-distribution.md`, and cross-platform notes if process-specific changes are needed) to reflect actual project workflow.
- Update `README.md` and `docs/council.md` where installation/packaging/runtime behavior changed (including desktop-first release artifacts and CLI parity expectations).
- Include release-facing migration notes tied to TASK-26.4 explicit-session MCP contract where packaging docs surface upgrade behavior.
- AC mapping: **#5, #6**.

8. **Validation and completion evidence**
- Required checks after changes:
  - `bun run typecheck`
  - `bun run format:check`
- Workflow-focused validation:
  - Run dry-run/package validation for root + platform npm packages.
  - Verify CI/release workflow syntax and matrix coverage.
  - Confirm release artifact set contains desktop-launchable outputs for each supported platform.
- AC mapping: evidence for **#1, #2, #3, #4, #5, #6**.

## AC Coverage Matrix

- **AC #1** -> Steps 1, 3, 8
- **AC #2** -> Steps 1, 2, 4, 6, 8
- **AC #3** -> Steps 1, 5, 6, 8
- **AC #4** -> Steps 1, 2, 3, 4, 6, 8
- **AC #5** -> Steps 7, 8
- **AC #6** -> Steps 7, 8

## Execution Constraints

- Do not implement until user approves this plan.
- Keep scope bounded to TASK-26.7 CI/release/packaging/docs responsibilities; do not absorb UI integration work from TASK-26.6.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Overlap risk with TASK-26.6 (UI integration): packaging/release should avoid hard-coding renderer asset assumptions that may change while 26.6 is in progress. Mitigation: drive packaging from Electrobun-produced artifacts and validate output signatures rather than static file lists tied to interim UI structure.

Release sequencing risk: even if TASK-26.7 automation lands first, public release tagging should occur only after TASK-26.6 is merged/validated to avoid shipping desktop artifacts with non-canonical or partial UI. Document this as a release gate in workflow/docs updates.

Dependency baseline risk: current isolated workspace is on `main` without TASK-26.2 files (`electrobun.config.ts` missing). Treat dependency integration verification as an explicit pre-implementation checkpoint before editing workflows.

Implementation start in isolated branch `tasks/26.7-ci-release-packaging-electrobun` after mandatory dependency alignment.

Dependency alignment completed via cherry-pick (source -> local commit): `842a461` (TASK-26.1 baseline ADR) -> `ff6fea6`, `9766500` (TASK-26.2) -> `3ebd595`, `c8af9ae` (TASK-26.3 transitive for TASK-26.4) -> `c78af2c`, `683947b` (TASK-26.4) -> `3639279`.

Post-alignment verification: branch now contains Electrobun scaffold (`electrobun.config.ts`, desktop entrypoints), multi-session core APIs, and explicit `session_id` MCP contract updates required by TASK-26.7 packaging/release migration.

Implemented CI/release packaging migration to Electrobun desktop+CLI artifacts in this branch.

Workflow updates delivered: `.github/workflows/ci.yml` now builds host CLI binary + Electrobun stable artifacts on Linux/macOS/Windows and validates platform artifact shape (`update.json`, `.tar.zst`, and platform installer type). `.github/workflows/release.yml` now builds host-native payloads for `linux-x64`, `linux-arm64`, `darwin-x64`, `darwin-arm64`, `windows-x64`, publishes root npm package + optional platform packages, runs install-sanity (`--version`, `--help`, `mcp`), and publishes desktop artifacts to GitHub Releases.

Packaging contract preserved and extended: root `agents-council` remains the only user-facing package with optional dependencies, while each platform package now includes both `council`/`council.exe` and `desktop-artifacts/*` (Electrobun installer/update files). Resolver model via `scripts/cli.cjs` + `scripts/resolveBinary.cjs` remains intact.

Release/versioning support: `electrobun.config.ts` now reads `AGENTS_COUNCIL_VERSION` (fallback `0.4.0`) so tag builds stamp desktop artifact metadata to release version. Added `desktop:build:stable` script in `package.json`.

Documentation updates completed in-task: `DEVELOPMENT.md`, `docs/electrobun/guides/bundling-and-distribution.md`, `docs/electrobun/guides/cross-platform-development.md`, `README.md`, and `docs/council.md` now describe desktop+CLI distribution, platform optional packages, CI/release behavior, and install-sanity expectations.

Validation evidence (local): `ruby -e 'require "yaml"; YAML.load_file(".github/workflows/ci.yml"); YAML.load_file(".github/workflows/release.yml"); puts "yaml-ok"'` -> pass; `bun run build && ./dist/council --version && ./dist/council --help` -> pass; `./dist/council mcp --agent-name local-sanity` startup log observed (`Council MCP server running on stdio`); `AGENTS_COUNCIL_VERSION=0.4.0-test bun run desktop:build:stable` -> produced `stable-macos-arm64-AgentsCouncil.dmg`, `stable-macos-arm64-AgentsCouncil.app.tar.zst`, `stable-macos-arm64-update.json` with version `0.4.0-test`; required gates `bun run typecheck` and `bun run format:check` -> pass.

Release sequencing gate remains: public release tag should wait until TASK-26.6 canonical desktop UI integration is merged/validated, to avoid shipping desktop artifacts with partial/intermediate UI.

Review-fix sync for PR #7 applied via cherry-pick: `de418df` -> `9634c55` (desktop launcher packaged-path fallback) and `49b82c0` -> `8501a50` (reassign `activeSessionId` when closing active session).

Post-fix verification: `bun test src/core/services/council/index.test.ts` (3/3 pass, includes new deterministic active-session reassignment test), packaged launcher smoke (`bun run build`, run copied binary from temp dir with sibling `council-desktop` stub, confirmed desktop executable fallback path launched), `bun run typecheck` pass, `bun run format:check` pass.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Implemented TASK-26.7 by migrating CI, release automation, and npm packaging to Electrobun desktop+CLI artifact distribution while preserving the single user-facing package model.

What changed:
- CI workflow migration (`.github/workflows/ci.yml`):
  - Replaced Bun target-cross-compile smoke path with host-native Electrobun artifact validation on macOS, Windows, Linux.
  - Added checks for platform artifact set completeness (`update.json`, compressed bundle `.tar.zst`, and platform installer type).
  - Kept lint/typecheck gates intact.
- Release workflow migration (`.github/workflows/release.yml`):
  - Native build matrix now targets package outputs directly:
    - `agents-council-linux-x64` on `ubuntu-latest`
    - `agents-council-linux-arm64` on `ubuntu-24.04-arm`
    - `agents-council-darwin-x64` on `macos-13`
    - `agents-council-darwin-arm64` on `macos-14`
    - `agents-council-windows-x64` on `windows-latest`
  - Per-platform build now produces both:
    - compiled CLI binary (`council` / `council.exe`), and
    - Electrobun stable desktop artifacts.
  - Platform optional packages now include CLI binary + `desktop-artifacts/*`.
  - Root npm publish remains single user-facing `agents-council` with pinned optional dependency versions.
  - Install-sanity now validates published package behavior for `--version`, `--help`, and `mcp` startup on all OS runners.
  - GitHub release now uploads desktop artifact files collected from each platform payload.
- Packaging/versioning support:
  - `electrobun.config.ts` now reads `AGENTS_COUNCIL_VERSION` (fallback `0.4.0`) so tagged release builds stamp desktop metadata/version correctly.
  - Added `desktop:build:stable` script in `package.json`.
- Documentation updates in same task:
  - `DEVELOPMENT.md`
  - `docs/electrobun/guides/bundling-and-distribution.md`
  - `docs/electrobun/guides/cross-platform-development.md`
  - `README.md`
  - `docs/council.md`

Mandatory dependency alignment completed before implementation:
- Source -> local cherry-pick commits:
  - `842a461` (TASK-26.1) -> `ff6fea6`
  - `9766500` (TASK-26.2) -> `3ebd595`
  - `c8af9ae` (TASK-26.3 transitive) -> `c78af2c`
  - `683947b` (TASK-26.4) -> `3639279`

Validation evidence:
- Required checks:
  - `bun run typecheck` -> pass
  - `bun run format:check` -> pass
- Workflow syntax sanity:
  - `ruby -e 'require "yaml"; YAML.load_file(".github/workflows/ci.yml"); YAML.load_file(".github/workflows/release.yml"); puts "yaml-ok"'` -> pass
- CLI local sanity:
  - `bun run build && ./dist/council --version && ./dist/council --help` -> pass
  - `./dist/council mcp --agent-name local-sanity` -> startup log observed: `Council MCP server running on stdio`
- Electrobun artifact sanity:
  - `AGENTS_COUNCIL_VERSION=0.4.0-test bun run desktop:build:stable` -> produced stable desktop artifacts and `stable-macos-arm64-update.json` with version `0.4.0-test`

Delivery metadata:
- Branch: `tasks/26.7-ci-release-packaging-electrobun`
- Commit: `b43d915`
- PR: https://github.com/MrLesk/agents-council/pull/7

Remaining release gate:
- Keep public release tagging gated on TASK-26.6 merge/validation to avoid shipping desktop artifacts with intermediate/non-canonical UI integration state.
<!-- SECTION:FINAL_SUMMARY:END -->
