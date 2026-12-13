---
id: TASK-31.9
title: Give long answers more room and let readers collapse each from either end
status: Done
assignee:
  - '@Codex'
created_date: '2026-12-12 22:31'
updated_date: '2026-12-12 22:37'
labels: []
dependencies: []
parent_task_id: TASK-31
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
The conversation leaves space unused on larger displays. Comparing several long replies is hard when the reader must scroll through each answer to reach the next one.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Widen the active conversation and composer to fit more text without shrinking type or overflowing a phone screen.
- [x] #2 Offer Collapse at the top and bottom of long agent answers, including linked replies. Start open, let the user reopen individual answers and leave short ones uncluttered.
- [x] #3 Keep the reader’s place when toggling, preserve other replies, and keep the full answer for quotes, reply targets and exports.
- [x] #4 Verify using desktop and narrow browser layouts with long and short messages, working terminals isolated from the live server. Update documentation and stage for the next launch.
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
Widen the active thread and matching composer in styles.css without changing the text size. Measure the rendered body of each agent answer to show accessible controls only on long messages. Default to expanded, use a short preview when collapsed and keep the selection per reply in the current page. Anchor the visible edge of a reply as it shrinks and prevent auto-scroll from hiding a reopened answer. Keep chat history, quoting and exports independent of display state. Compare before and after in the isolated compiled UI with long Markdown, short replies, keyboard and phone checks. Update the guide, run the project checks and prepare the tested binary for the next launch without interrupting the current server.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Compared the same sample conversation at 1487px. The thread limit increased from 884px to 1080px, the reply text area grew from 619px to 817px and the first answer took 192px less height at the same 15px font size. The growing input leaves an extra 25px of reading space in Chromium. A 375px layout went from 261px to 282px of reply text. No horizontal overflow at 320px or 375px.

Tested top, bottom and keyboard controls on multiple independent answers, a linked follow-up and a long code block. Kept the header or next reply at the same vertical coordinate. Verified the start of the final answer is visible after expansion. Fixed and retested a keyboard focus issue when reopening a folded reply after switching chats.

An isolated offline terminal streamed a short response, then enough lines to show the controls. Folding it mid-stream and switching terminal views preserved both the draft and the entire completed response. Verified full quotes, original links, Markdown and PDF output while folded. No live CLI was contacted.

All 58 tests passed with 519 assertions. Type checking, formatting, lint, diff and compiled CLI smoke checks passed. Biome still warns about two unrelated broken skill links. Staged the compiled executable by renaming it in place. The server still returned HTTP 200 and retained all three child processes.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
The active conversation and input are wider, with more vertical room when the input is short. Answers at least twelve lines tall offer Collapse at the top and bottom. Each keeps its own one-line preview, Expand button and reply and quote actions. Folded state lasts while switching chats and terminals on the same page. Refreshing opens answers again. Updated the guide and UI checklist, added a regression test and verified the compiled UI on desktop and phone layouts. The current server remains live until the next restart. No schema or CLI changes.
<!-- SECTION:FINAL_SUMMARY:END -->
