---
id: TASK-28
title: Summon agents directly in Council and simplify chat with profile receipts
status: Done
assignee:
  - '@Codex'
created_date: '2026-12-12 00:24'
updated_date: '2026-12-12 00:35'
labels: []
dependencies: []
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
The local conversation should be the main view of each council. Bringing an agent into the current conversation should take one action. Keep the underlying interactive terminals available for sign-in and direct use. Only actual text belongs in message rows.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Summoning one or more agents keeps the current conversation and draft visible. Recognized idle prompts can receive messages without a second join action. Sign-in, choices and existing input stay under user control.
- [x] #2 A prominent Council view offers easy access to active terminals and adding other agents, including after messages have been sent.
- [x] #3 User messages align right, agent messages have distinct colors, and delivery and read states use small agent icons with accessible details. No extra rows appear for empty, waiting or interrupted replies.
- [x] #4 Automated and browser checks cover summoning, safe prompt detection and receipts, including on narrow screens. Update the user guidance.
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
Keep Council and its composer visible on launch and during summoning. Replace the launch gate with in-chat summon actions and smaller terminal shortcuts. Recognize empty terminal prompts from the emulator and pause for setup, approval, active input and unfamiliar screens. Let people recover from the terminal. Group delivery and action controls in small per-agent receipts. Put user messages on the right, and color replies by agent. Test prompt conditions, routing and UI flows on large and narrow screens, refresh the docs and keep the running session on port 5123 intact.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Replaced the extra join step with automatic connection on a recognizable empty prompt. Preserved terminal controls for setup, approval and unfamiliar layouts. The active council and draft stay visible during summons. Added compact profile receipts and separate colors per agent. Updated README, the example screenshot, developer guide and UI checks.

Verified bun run typecheck, bun run format:check, bun run lint, bun run test (13 passed, 82 assertions), packaged executable smoke test and git diff --check. Biome still warns about two existing broken links in .agent/skills. Desktop and phone browser flows passed with offline terminal replies, including adding agents during a conversation, retaining a draft, inspecting receipts, stopping tracking and quoting. Checked all three real setup screens without sending provider messages. Verified the new packaged interface on port 5124. The running conversation on 5123 is unchanged.

No data migration. Existing servers keep their original UI and live processes until stopped. The new server starts a fresh council. Added agents receive newly addressed messages only. The quote action can share earlier context.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Made the conversation the main view. Summoning an agent now connects it when its terminal is ready. Agent profiles handle delivery, acknowledgement and interruption details, leaving the chat for right-aligned user messages and colored replies. Type, format, lint, test, packaged smoke and browser checks passed. Terminal prompt detection depends on the CLI layout. Sign-in, permissions and unfamiliar prompts still need user attention. Browser checks used offline replies.
<!-- SECTION:FINAL_SUMMARY:END -->
