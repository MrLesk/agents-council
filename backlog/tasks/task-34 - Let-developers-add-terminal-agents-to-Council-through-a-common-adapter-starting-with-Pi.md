---
id: TASK-34
title: >-
  Let developers add terminal agents to Council through a common adapter,
  starting with Pi
status: Done
assignee:
  - '@codex'
created_date: '2026-12-15 07:28'
updated_date: '2026-12-15 07:52'
labels: []
dependencies: []
modified_files:
  - .github/workflows/release.yml
  - DEVELOPMENT.md
  - README.md
  - docs/agents.md
  - docs/council.md
  - docs/ui-spec.md
  - examples/agent/index.ts
  - package.json
  - scripts/smoke.mjs
  - src/agents/adapter.ts
  - src/agents/antigravity.ts
  - src/agents/catalog.ts
  - src/agents/claude.ts
  - src/agents/codex.ts
  - src/agents/menus.ts
  - src/agents/pi.test.ts
  - src/agents/pi.ts
  - src/agents/plugins.ts
  - src/agents/prompt.ts
  - src/agents/registry.test.ts
  - src/agents/registry.ts
  - src/cli/ask.test.ts
  - src/cli/ask.ts
  - src/cli/index.ts
  - src/core/council.ts
  - src/core/history.ts
  - src/core/markers.test.ts
  - src/core/markers.ts
  - src/core/model-switch.test.ts
  - src/core/model-switch.ts
  - src/core/protocol.ts
  - src/core/terminal.ts
  - src/interfaces/chat/server.test.ts
  - src/interfaces/chat/server.ts
  - src/interfaces/chat/ui/app.tsx
  - src/interfaces/chat/ui/catalog/main.tsx
  - src/interfaces/chat/ui/components/Composer.tsx
  - src/interfaces/chat/ui/components/Conversation.test.tsx
  - src/interfaces/chat/ui/components/Conversation.tsx
  - src/interfaces/chat/ui/components/Members.test.tsx
  - src/interfaces/chat/ui/components/Members.tsx
  - src/interfaces/chat/ui/components/ModelPicker.tsx
  - src/interfaces/chat/ui/components/Sidebar.tsx
  - src/interfaces/chat/ui/components/TerminalView.tsx
  - src/interfaces/chat/ui/components/Transcript.test.ts
  - src/interfaces/chat/ui/components/Transcript.tsx
  - src/interfaces/chat/ui/hooks/useCouncil.ts
  - src/interfaces/chat/ui/library/Marks.tsx
  - src/interfaces/chat/ui/library/Messages.tsx
  - src/interfaces/chat/ui/library/agents.css
  - src/interfaces/chat/ui/library/index.ts
  - src/interfaces/chat/ui/library/library.test.tsx
  - src/interfaces/chat/ui/library/tokens.css
  - src/interfaces/chat/ui/print.css
  - src/interfaces/chat/ui/styles.css
  - src/test/agent.ts
  - tsconfig.json
type: enhancement
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
A developer should be able to implement an agent for the browser and CLI from a public contract, following Groma 3's scanner model. Keep the existing terminal-only behavior and use Pi as proof of the design.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 The same documented interface handles Council input and terminal observations for each agent. The host owns the terminal, permission decisions, message queue, tags, and discussion limits.
- [x] #2 Claude, Codex and Antigravity keep their existing behavior through the contract. Agent-specific menu, readiness and display choices stay in adapters.
- [x] #3 A Pi adapter works in browser and shell without special Pi branches in the host, using just the interactive CLI.
- [x] #4 The adapter catalog drives recipients, identities, settings and history. Unknown or invalid adapters cannot launch arbitrary commands through the browser or break unrelated chats.
- [x] #5 An example and tests show how to implement, register and verify another adapter, including the built executable.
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
1. Use Groma 3's scanner approach with a typed default export per adapter, one checked registry and a copyable, self-contained example. Keep the unmodified interactive CLI as the only transport. Council owns process lifetime, permissions, queues, message tags, parsing and bounded peer discussion.
2. Extract the existing three agents' prompt, setup, model picker, identity and capabilities into the same interface. Pass a rendered terminal view and the outgoing Council text to adapters. Accept only the state, menu keys, paste signals and cleaned lines needed by the host.
3. Drive browser choices, CLI lookup, saved chats, author labels, colors, receipts and settings from the registry. Allow trusted local modules by explicit path with no project scanning. Keep history readable after an adapter is removed.
4. Implement Pi using the same API as independent contributors. Verify the actual interactive terminal in an isolated home, then prove delivery and replies, a separate local adapter, failure paths and existing behavior offline. Document the contract, test and build the executable.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Separated the terminal contract, per-agent menus and readiness checks, and profile catalog. Pi’s actual CLI in a temporary home showed a bordered editor, a collapsed paste marker, a multi-choice trust prompt, and padded Markdown fences when displaying a local sample transcript. Verified local example installation, listing and removal with the compiled executable. No agent accounts used.

Implemented the shared AgentAdapter and bundled four adapters. The user chose explicit installation of trusted local files and a bundled Pi adapter. The browser receives display and model information only. Council starts each interactive command without arguments. The terminal, permission decisions, delivery, reply limits and saved conversations stay in Council.

Validated the compiled app in Chromium at desktop and mobile widths with five offline agents including a separately installed example. Verified three-agent addressing, all five replies and operation when the Pi command is missing. Confirmed the real Pi CLI in an isolated home displays Sign in and Folder access without sending messages. Its full folder menu remains in the terminal. The test for this prompt now mirrors its longer form. Used a local Pi sample transcript for Markdown and terminal paste checks. No live model requests or changes to running user sessions.

Checked the built binary, the UI catalog, the release smoke test and a separate TypeScript consumer of a locally packed npm package. Added a public guide and copyable example, updated developer and web docs, and included the adapter type in release packaging. Stable agent IDs keep saved chats compatible. No migration needed. Local adapters have user permissions and load on server startup. Pi uses its native model menu.

Final checks passed with all 107 tests and 994 assertions, bun run typecheck, bun run format:check, bun run lint, bun run build, bun run ui:catalog, node scripts/smoke.mjs and git diff --check. Biome reports two existing broken links in .agent/skills.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Developers can copy the documented AgentAdapter example and use council agent add <path> to add an interactive CLI without rebuilding Council. Pi ships alongside Claude Code, Codex and Antigravity through the same interface. The browser, shell, saved chats and receipts use the same catalog. Existing chats require no migration. Verified 107 tests, the compiled app, a separate package consumer, five offline agents and Pi’s real startup prompts. Live provider replies were not tested. Install only trusted files and restart open web servers to refresh the catalog.
<!-- SECTION:FINAL_SUMMARY:END -->
