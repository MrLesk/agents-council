---
id: TASK-31.7
title: Show who is thinking and replying in a group chat
status: Done
assignee:
  - '@Codex'
created_date: '2026-12-12 22:03'
updated_date: '2026-12-12 22:09'
labels: []
dependencies: []
parent_task_id: TASK-31
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
When several CLI participants work on the same question, the small receipts make it hard to see which replies are still coming. Add a live group activity indicator to the chat using its existing delivery state.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Show active participants together near the composer with recognizable profiles and a thinking or replying label that updates as each participant finishes.
- [x] #2 Keep the chat clear of indicators for waiting setup, queued copies, observers and silent reviews. Clear the status on completion, interruption, cancellation and room changes.
- [x] #3 Cover group states, mobile layout and reduced motion. Update the browser checklist.
- [x] #4 While Markdown arrives, hide empty code blocks and their Copy controls without hiding real code or changing the raw reply.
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
Use the existing per-chat replies and terminal states. Group active respondents by thinking and visible reply text above the composer with their profile icons and motion-aware dots. Ignore silent observers, blocked prompts and silent peer reviews. Verify through component tests and an isolated browser with offline terminals. Suppress the empty Markdown code wrapper seen in Alex’s Antigravity screenshot. Test partial fences and real code, update documentation, then stage the compiled UI for the next launch without interrupting any running sessions.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
The group status reads existing live turn and terminal state. An addressed agent starts as thinking and changes to replying when answer text arrives. Silent readers, pending permission prompts and silent peer reviews stay out of the list. Read receipts no longer imply that every agent will reply. Markdown skips empty and whitespace-only code blocks while leaving the underlying text intact.

All 55 tests passed with 478 assertions. Type checking, formatting, lint, git diff --check and the compiled CLI smoke check passed. Biome still warns about two pre-existing broken links in .agent/skills.

Verified in two isolated Chromium runs with three offline terminal stand-ins at 1180 × 755 and 375 × 720. Checked mixed activity, completion, chat changes, draft preservation, reduced motion and a streamed Antigravity code fence. The first code appeared before completion with one Copy button. Checked the exact copied text using an isolated clipboard stub.

Staged the compiled executable via a rename for the next launch. Verified the original server and all three child processes kept their IDs, and the server still returned HTTP 200. No signed-in agent prompts were sent.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Added grouped activity above the composer and suppressed empty code panels when Markdown is still arriving. Updated the user guide and browser checklist. All 55 tests passed, including new activity and streaming regressions. Offline browser and release checks passed. Thinking is inferred from delivery until visible answer text arrives. No change to terminal communication or chat files, no migration required. The running chat keeps its current UI until Council restarts.
<!-- SECTION:FINAL_SUMMARY:END -->
