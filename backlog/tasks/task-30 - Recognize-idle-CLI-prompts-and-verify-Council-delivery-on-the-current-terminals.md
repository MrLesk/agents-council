---
id: TASK-30
title: >-
  Recognize idle CLI prompts and verify Council delivery on the current
  terminals
status: Done
assignee:
  - '@Codex'
created_date: '2026-12-12 13:28'
updated_date: '2026-12-12 13:35'
labels: []
dependencies: []
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
The active Claude terminal shows a plain Try suggestion in a blank input box and Council incorrectly requests review. Two running browser builds also show different controls for the same project. Fix recognition without typing into drafts or trust prompts. Check real terminal behavior, the receipt flow and the local version users open.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 The observed Claude Code input hint is usable from Council in plain and colored terminals. A user draft, a pending reply or a real permission prompt still blocks sending.
- [x] #2 Test delivery and acknowledgement through the terminal, including a follow-up. Verify the three-agent setup, review, and recipient controls in a browser.
- [x] #3 Serve the verified build from the local project. Clearly identify and resolve stale previews without losing ongoing work. Record what was verified on the live CLIs.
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
Reproduce the observed blank prompt in the xterm emulator. Compare locally launched CLI screens in color and without color. Restrict any special hint handling to the right agent, cursor, screen and input state. Verify real setup screens stay blocked. Check paste, response and ready-again behavior with interactive tests. Run browser checks against the compiled app. Check both existing project servers before updating and preserve any in-use draft or session. Refresh the guide and run the required checks.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Reproduced Claude Code 2.1.346 in the inherited NO_COLOR environment and with terminal styling. With styling the actual suggestion is dim while the same words typed as a draft are ordinary text. The child terminal now retains this distinction. Only a fresh Claude process may use the narrowly matched plain suggestion inside its input borders. Direct input or a Council send turns off the plain-text fallback.

On installed CLIs, verified Claude at startup, with a matching direct draft at the first column, after clearing, and with an unsubmitted message paste. Resized all three from 36 to 128 columns. Actual Codex 0.177.3 and Antigravity 1.5.30 still require explicit trust decisions. Confirmed in the browser that each terminal opens above the draft, keeps the full recipient list and can be closed without decisions. No live account message was submitted or trust granted.

The desktop and phone browser flows passed using offline terminal programs. These covered sending to three, a pair, one agent, repeated messages, receipts, pending turns, setup and changing screen size. All 16 tests passed with 110 assertions and the focused cases passed three times. Typecheck, format, lint, executable smoke test and git diff --check passed. Biome lists two existing broken links in .agent/skills.

Stopped the old server on 5124 and verified its child processes exited. The default server held no turns and no connected browser when the binary was replaced. Restarted it with the fixed build on 5123. The only running Council has a single Claude, Codex and Antigravity terminal. No storage migration.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Fixed the false request to review Claude Code on an empty example prompt, while keeping real drafts and setup choices protected. The UI now names the setup action when known. Verified the new binary in a browser with the installed CLIs and a full send and reply cycle using offline test terminals. Only 5123 remains active. Authenticated replies remain untested. Real Codex and Antigravity setup decisions belong to the user.
<!-- SECTION:FINAL_SUMMARY:END -->
