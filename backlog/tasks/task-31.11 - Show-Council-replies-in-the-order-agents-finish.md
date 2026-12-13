---
id: TASK-31.11
title: Show Council replies in the order agents finish
status: Done
assignee:
  - '@Codex'
created_date: '2026-12-12 22:50'
updated_date: '2026-12-12 22:53'
labels: []
dependencies: []
parent_task_id: TASK-31
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
The chat currently shows answers in participant order. When one agent takes longer it can insert a new answer above a message already on screen. Show new answers at the time Council receives the completed reply, including follow-ups.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Finished replies appear in completion order even if the agent that began first finishes last. Late answers and peer follow-ups do not jump ahead of newer messages.
- [x] #2 Live previews stay below completed messages, with the original receipts and reply links intact.
- [x] #3 The order survives refresh and restart and matches chat exports. Older chats keep their existing order when finish times are unavailable.
- [x] #4 Exercise different start and finish orders with offline terminals and cover the behavior in tests and documentation.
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
1. Stamp each final answer when the terminal reader recognizes its matching done marker. Use the same increasing clock for human messages so simultaneous finishes have a clear order. Persist the optional finish time.
2. Build one chronological list for the chat and its TXT, Markdown and PDF exports. Include later messages and peer follow-ups, keep previews below finished answers, preserve original per-message recipients, and fall back to saved order for older transcripts.
3. Exercise delayed first speakers and replies across a newer send, verify live previews and ordering after restart, and check links, receipts and exports. Run project checks and browser smoke tests without restarting active sessions.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Found that the thread and exports iterated the original participant list for each turn. Added an optional finish time when Council reads the done marker and one chronological view for human messages, answers and peer follow-ups. Live previews stay last and receipts remain on the original turn.

All 63 tests passed (592 assertions). Typecheck, format, lint, git diff --check and the compiled CLI smoke test passed. Biome still reports two existing broken links in .agent/skills. Tested an isolated Chromium chat and three offline terminals with Claude streaming first and finishing last. Sent a second question before Claude finished. Verified order, links and receipts, at phone width and after browser reload and server restart. Verified TXT, Markdown and the PDF print view. Checked that an old transcript kept its order and that long answers could still collapse.

Updated README, docs/council.md and docs/ui-spec.md. No history migration is required. The earlier order is retained for chats without finish times. Staged the tested binary for the next restart and verified that all live agent processes stayed running.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
The chat and all exports now order replies by when Council sees each terminal finish. A slow agent can no longer insert an answer above a finished reply or a later question. Streaming previews remain below completed messages, and the original receipts and reply links stay intact. All 63 tests passed along with project checks and isolated browser and CLI tests. Older transcripts have no completion times, so their order stays as saved. The binary is ready for the next restart.
<!-- SECTION:FINAL_SUMMARY:END -->
