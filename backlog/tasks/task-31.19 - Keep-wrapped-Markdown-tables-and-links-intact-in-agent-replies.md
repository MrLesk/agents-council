---
id: TASK-31.19
title: Keep wrapped Markdown tables and links intact in agent replies
status: Done
assignee:
  - '@codex'
created_date: '2026-12-13 10:31'
updated_date: '2026-12-13 10:38'
labels: []
dependencies: []
modified_files:
  - src/core/answer.ts
  - src/core/markers.ts
  - src/core/markers.test.ts
  - src/interfaces/chat/ui/components/ReplyText.test.tsx
  - src/interfaces/chat/ui/styles.css
  - docs/council.md
  - docs/ui-spec.md
parent_task_id: TASK-31
type: bug
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
A terminal can split a table cell over multiple screen rows or break a link at the end of a line. Council then displays extra rows, raw Markdown and invalid addresses. Repair the reply text for both saved chats and incoming terminal output.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 The reported table renders with five complete rows and a usable link when reopening an existing chat. Keep the saved file untouched on read.
- [x] #2 Live answers and previews keep wrapped cells, link targets and source references together. Keep valid Markdown, fenced code and unrelated content intact.
- [x] #3 Check the example, repeat loading, Markdown and text exports, and regression tests in an isolated environment. Leave live agents running.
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
1. Reproduce the broken rows and link with small fixtures and compare with the supplied conversation.
2. Repair terminal line breaks in shared answer cleanup so restored chats, live replies, peer context and exports agree. Preserve code and ordinary tables.
3. Verify using a read-only copy of the supplied transcript, terminal and browser renderers and full checks. Stage the tested build for the next restart.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Reproduced ten rendered rows, five empty cells and a broken Markdown link on a copy of the reported conversation. The repaired table has five complete rows and a usable link. The shared cleaner also handles split source references and an indented numeric comparison. No migration needed. Reading the existing transcript left its checksum unchanged.

Verified the copy after save and reload in a separate store, both text exports and print markup. Chromium and WebKit passed at 1520, 390 and 320 px. Table labels now keep whole words. Added terminal and renderer regressions with escaped delimiters, links, fences and code.

All 79 tests and 714 assertions passed. Type checking, formatting, lint, git diff --check and the compiled CLI smoke check passed. Biome still reports two existing broken links in .agent/skills. Installed the tested binary for the next restart and verified that the server and six live processes stayed up.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Council now repairs split Markdown table cells and link destinations when reading terminal output and saved replies. Table columns stay readable on narrow screens. Verified the supplied example, exports, both browser engines and all 79 tests. The change takes effect after a restart. Ambiguous fragments without a matching table header and divider remain untouched.
<!-- SECTION:FINAL_SUMMARY:END -->
