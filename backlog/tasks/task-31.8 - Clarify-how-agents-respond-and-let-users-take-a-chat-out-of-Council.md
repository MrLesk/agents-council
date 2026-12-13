---
id: TASK-31.8
title: Clarify how agents respond and let users take a chat out of Council
status: Done
assignee:
  - '@Codex'
created_date: '2026-12-12 22:09'
updated_date: '2026-12-12 22:19'
labels: []
dependencies: []
parent_task_id: TASK-31
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
The sharing choices in Chat options do not explain who sees the answers or what happens next. Users also need a readable copy of the current conversation and an easy way to tell another local agent where to find it.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Explain both per-chat modes and their effect on other agents and usage before the user chooses. Preserve the existing default, limits and saved preference.
- [x] #2 Make TXT, Markdown and PDF available from Chat options. Preserve chat order, authors, addresses, reply context and code. Keep terminal data, draft text and silent receipts out.
- [x] #3 Copy the selected chat’s absolute file path with success and fallback feedback. Support project moves, No folder, restored conversations and empty chats.
- [x] #4 Verify the menu and exports in an isolated browser including mobile layout, long PDF content and local file access. Document the actions and keep active Council sessions running.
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
Keep delivery rules and the default. Show both reply options, their timing and usage impact in Chat options. Separate exports and deletion. Use the existing local JSON file after successful loads, saves and moves. Copy its absolute path on click with a manual alternative if the browser blocks it. Format one ordered conversation for TXT, Markdown and a dedicated browser print layout for PDF. Reuse the installed Markdown parser for readable plain text. Check local persistence, mobile and keyboard operation, downloaded files, printed pages and terminal isolation. Update the user guide and browser checklist. Stage the tested build for the next restart without stopping active sessions.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Replaced the timing-only choices with two radio options that show the consequences for all agents. Verified the default and both choices in an isolated browser. File paths are derived from successful History loads, saves and moves and stay outside saved JSON. Tests covered loaded and moved chats with and without folders.

Downloaded TXT and Markdown from a restored conversation in Chromium. Tested copying the saved file path and falling back to a selectable input when clipboard access was denied. Rendered and inspected a four-page PDF with multilingual text, tables, long code and reply links. The clipboard and command-line programs were local test stand-ins.

Both final test runs passed all 57 tests with 512 assertions. Type checking, formatting, lint, git diff --check, frozen lockfile validation and compiled CLI smoke checks passed. The two existing broken links in .agent/skills still produce Biome warnings.

Tested interrupt-free export from an active offline terminal. Checked a letter-size PDF and all four pages of an A4 transcript using Poppler. No private terminal text, controls or drafts were printed. Verified keyboard selection, persistence after restart, new chats and 320px and 375px layouts. TXT and Markdown kept links, code indentation, reply context and non-English text. The installed Markdown parser and its types are now explicit development dependencies at their existing versions.

Replaced the built executable with a rename for the next launch. The existing server returned HTTP 200 and retained the same three terminal processes. No restart and no live agent messages.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Chat options now explains when other agents see an answer and whether they can reply. Users can download plain text and Markdown, save a print layout as PDF or copy the current saved chat path. The file stays local and changes location when the chat moves. No storage migration or change to terminal communication. Added automated checks and updated help, README and the browser checklist. All 57 tests and the build smoke check passed. PDF uses the browser’s Save as PDF destination. Active sessions keep their current UI until the next Council restart.
<!-- SECTION:FINAL_SUMMARY:END -->
