---
id: TASK-31.3
title: Show clean final answers from each terminal in the chat
status: Done
assignee:
  - '@Codex'
created_date: '2026-12-12 19:49'
updated_date: '2026-12-12 20:09'
labels: []
dependencies: []
parent_task_id: TASK-31
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
A live Codex response includes terminal commands and their output inside the answer. Claude wraps paragraphs across lines. Inspect the three local terminal interfaces through multiple turns and improve the shared messages while preserving real answer structure and the original terminal.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Compare interactive rendered output and chat messages across two test rounds for Claude, Codex and Antigravity, recording any live blockers.
- [x] #2 Hide terminal tool output, progress and framing in chat and peer text. Keep real paragraphs, lists, examples, inline formatting and code readable and preserve raw terminals.
- [x] #3 Verify with replay cases, installed CLI sessions where available, and mobile and desktop browser tests. Document the behavior.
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
Reproduce two user turns in isolated terminals. Inspect the existing live screens read-only to identify terminal chrome. Add a final-answer boundary and a conservative fallback for existing rendered answers. Strip tool traces before sharing, keep original terminals intact, handle wrapping and code, and improve browser formatting. Validate by replaying the outputs, automated tests, and desktop and phone browser flows. Respect the user's choice on restarting.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Compared two live rounds of prose, lists and code in Claude Code 2.1.346, Codex 0.177.3 and Antigravity 1.5.30, then repeated with the new prompt. Replayed prior terminal screens locally. Removed a Codex tool trace, joined wrapped Claude text and recognized an Antigravity closing tag with an extra backtick. Two real group runs caught and verified a fix for Antigravity's repeated placeholder. The last run returned three formatted replies and three silent peer receipts, with all sessions ready afterward.

The final run passed all 39 tests, typecheck, formatting, lint, git diff --check, the compiled CLI smoke check and browser checks at 1360×940 and 390×810. Biome still reports the two pre-existing broken skill links. Updated README, internal docs, the browser checklist and in-app help.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
The reader waits for a final answer marker before showing a preview. It keeps commands and progress out of shared answers and preserves Markdown, including copyable code. The underlying terminal stays available. Older chats load with a best-effort cleanup and older two-tag replies still work. No manual migration. Terminal layout changes can still affect detection. The updated server passed a browser check on the restored conversation.
<!-- SECTION:FINAL_SUMMARY:END -->
