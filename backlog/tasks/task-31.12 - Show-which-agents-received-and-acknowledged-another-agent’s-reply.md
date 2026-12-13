---
id: TASK-31.12
title: Show which agents received and acknowledged another agent’s reply
status: Done
assignee:
  - '@Codex'
created_date: '2026-12-12 22:54'
updated_date: '2026-12-12 22:59'
labels: []
dependencies: []
parent_task_id: TASK-31
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
When an agent posts an answer, readers need to know which other agents got it and which acknowledged it. Use compact profile receipts like the checks under user messages. Respect the chat’s existing sharing schedule.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Agent answers and follow-ups show compact profiles for other agents that actually received them, distinguishing sent from acknowledged. No self-receipt or extra chat row appears.
- [x] #2 Receipt changes come from the exact prompt that carried the answer. Deferred sharing waits for that prompt, and a silent acknowledgement counts. No extra prompts or changes to the reply limits.
- [x] #3 Receipts survive a restart and older chats remain readable without invented receipts.
- [x] #4 Verify both sharing settings, explicit replies, and incomplete deliveries with offline agents and browser checks. Document the behavior.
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
1. Use the already selected peer answers and explicit reply target of each terminal prompt. Record a sent check on the source message when the prompt is submitted, and a read check on its matching acknowledgement. Keep earlier read checks, skip the author and retain the existing per-process sharing logic.
2. Persist the optional receipts with each answer. Reuse the chat’s compact receipt icons under the answer, including when collapsed. Provide an accessible explanation on tap or hover.
3. Test immediate and deferred sharing, silent acknowledgement, follow-ups, late and missed deliveries, explicit reply targets, and saved history with offline terminals. Verify at desktop and phone widths, update the docs and prepare a tested build for the next restart without disturbing live sessions.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Recorded sent and read on the exact shared posts at terminal submission and acknowledgement, including explicit reply targets. Kept the original sharing modes, limits and scheduling in place. The same compact profile control now appears below agent answers and stays visible when folded.

All 64 tests passed (622 assertions), including immediate discussion, deferred and silent sharing, manual Enter, missing acknowledgements, stalled participants, explicit reply targets, follow-ups, saved history and older files. Typecheck, format, lint, git diff --check and the compiled CLI smoke check passed. Biome still reports two existing broken links in .agent/skills.

Verified in isolated Chromium with offline terminal fixtures at desktop, 375px and 320px widths. Checked live and restored receipts, popovers, silent reads, submitted and unacknowledged prompts, stable checks on re-share, collapsed answers and old transcripts. Updated README, docs/council.md, docs/ui-spec.md and help. Existing chat files require no migration. Prepared the binary on disk and confirmed the live server and three CLI processes were still running.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Agent answers now show other agents’ profile checks when their terminals receive a prompt containing the answer. A matching acknowledgement turns the checks blue, even for silent readers. The existing sharing schedule and prompt count stay the same. Receipts persist with each reply, and older chats keep their existing data. The checks indicate prompt acknowledgement and cannot establish how much of a quote an agent understood. All 64 tests, project checks, isolated browser checks and the compiled CLI smoke test passed. The new binary is ready for the next restart.
<!-- SECTION:FINAL_SUMMARY:END -->
