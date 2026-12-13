---
id: TASK-32
title: Ask a group of agents for feedback from the command line
status: Done
assignee:
  - '@codex'
created_date: '2026-12-13 18:15'
updated_date: '2026-12-13 18:25'
labels: []
dependencies: []
modified_files:
  - src/cli/index.ts
  - src/cli/ask.ts
  - src/cli/ask.test.ts
  - src/core/council.ts
  - src/core/history.ts
  - src/interfaces/chat/server.ts
  - README.md
  - DEVELOPMENT.md
  - docs/council.md
type: enhancement
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
A person or a coding agent should be able to consult Claude Code and Antigravity from a shell and follow up on their advice without opening the web workspace or setting up another integration. Agents must still run through their own interactive terminals. Live context and a readable chat history have different lifetimes.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 A shell caller can ask just the chosen agents a question in the working project and get attributed answers, including output a program can read.
- [x] #2 The caller can follow up with the same agents while their live context is available, with an explicit way to finish the conversation.
- [x] #3 The caller can tell which conversations are saved and when live context ends. Existing browser commands and chats still work.
- [x] #4 A missing CLI, manual permission prompt, interrupted reply or timeout surfaces a clear outcome without silently granting access or losing completed answers.
- [x] #5 Document and test the command flow and lifecycle with offline interactive terminals and the compiled executable.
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
1. Extract the browser's existing terminal handling and bounded discussion logic for both front ends and run its regression tests.
2. Implement council ask for one question and council talk for a live conversation with one question per line. Use the shell directory, explicit agents, JSON output, manual permission handling and bounded waits. Reuse agents only within that process. Finish on input close, an explicit exit, interruption or a failed delivery. Do not start a detached server.
3. Leave ordinary shell runs off disk. Provide --save to write an existing-format transcript for the current project on exit. Keep browser project selection unchanged.
4. Verify with offline agent terminals, packaged CLI and web smoke checks. Document live context, saving and the structured output.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Extracted the existing room, terminal launch, send, and peer discussion code into src/core/council.ts. All 45 browser server tests passed against the shared code, including manual trust, sharing and session cleanup. TypeScript and formatting checks passed.

One-shot shell tests verified choice of agents, JSON results, linked peer replies, independent replies, input via a pipe, manual permissions, silent completion, timeout and process cleanup. No agent accounts used. Live conversations will use the caller's open process so agents cannot linger after its normal exit.

Verified real shell input and output using isolated executable stand-ins for the agent CLIs. The live test checked process IDs across turns, directed messages, deferred peer receipts, inherited preferences, a single transcript on exit, unchanged project selection, and closed terminals. EOF, timeout, folder permission and save failures have regression coverage.

Ran bun run typecheck, bun run format:check, bun run lint, bun run test (92 passed, 838 assertions), bun run build, node scripts/smoke.mjs and git diff --check. Biome still reports two existing broken links in .agent/skills. Used the macOS binary with isolated HOME and PATH for ask, talk, interrupts while reading and waiting, /exit and clean shutdown. Verified that the compiled web server listed and reopened the saved conversation without starting agents. No paid CLI requests were sent.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
A shell caller can ask named agents a single question or keep their live terminals open for follow-ups. Both modes reuse browser delivery, reply parsing and bounded discussion. They accept piped input, produce named answers or JSON, keep completed replies on failure and leave permissions to the user.

Live context lasts for the foreground process. The optional --save flag writes a normal project transcript on exit. Existing browser commands and data need no migration. A running browser server loads the saved transcript the next time it starts. Tests and compiled smoke checks passed on macOS with offline agents. Real accounts and other platforms were not exercised.
<!-- SECTION:FINAL_SUMMARY:END -->
