---
id: TASK-29
title: >-
  Keep the chat draft in view while agents need setup and make addressing
  explicit
status: Done
assignee:
  - '@Codex'
created_date: '2026-12-12 12:49'
updated_date: '2026-12-12 12:58'
labels: []
dependencies: []
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
The bottom agent buttons look like status controls but change who receives the message. An unavailable agent also leaves the user with a disabled arrow and one vague instruction. Make it clear what each agent needs, how to resolve it and who receives a message. Keep direct terminal actions under the user’s control.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Use one clearly labeled address control with explicit choices for everyone, one agent or a pair. Inspecting an agent never toggles a recipient.
- [x] #2 Show what blocks the group send, including project hook and folder trust prompts. Review each prompt from the conversation with the draft preserved. Only the user decides how to respond in the terminal.
- [x] #3 A user can deliberately send to just the ready agents without changing future recipients. A group send never silently drops a selected agent, grants permission or sends a draft later.
- [x] #4 Verify the illustrated three-agent scenario, busy agents, normal chat, keyboard and small screens with offline test agents. Refresh the guide and preview.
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
Keep the existing rules for sending to explicitly selected terminals. Replace the three toggle buttons in the composer with one To menu with named choices. Use the existing send action for both the group and a clearly labeled one-message shortcut to a ready subset. Derive a short reason from the rendered terminal when blocked and display it on the existing agent controls. Reuse the native terminal view above the draft for setup and offer the next review or return to typing. Keep all prompts, approvals and final sends manual. Exercise the screenshot flow, missing or busy agents, keyboard and phone layouts with local test programs. Run the required checks and update the browser guide and image. Preserve the active server.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Read-only inspection of the current Codex and Antigravity screens reproduced two different prompts. The new reader recognizes the hooks decision and the folder trust question. No input, approval or resizing was sent to those live terminals.

The To menu lists each small group by name. Reviewing a prompt keeps the draft on screen. When the CLI is ready, focus returns to the message without opening another terminal or pressing Enter. The explicit shortcut lists the agents who will receive that one message.

Verified the packaged build in Chromium using offline programs on desktop and at 390px and 320px widths. Checked closing profiles, keyboard review with draft retention, no implicit input or send, all three recipients, a pair, one agent, a ready-only send, busy agents, adding agents mid-chat, receipts, and quoting. Confirmed the live preview and help on 5123. The older 5124 server remains running. Updated README, screenshot, help, browser checklist and developer notes.

bun run typecheck, bun run format:check, bun run lint, bun run test (14 tests and 92 assertions), executable build, node scripts/smoke.mjs and git diff --check passed. Biome still reports two existing broken links in .agent/skills. No migration or CLI argument changes.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Replaced recipient toggles with explicit choices so opening a terminal leaves the audience unchanged. Added in-chat review for terminal setup and permission requests with the original draft in view. Users may also send once to the ready agents shown on the button. The app does not queue the draft, answer setup questions or forward a skipped message. Unit, terminal, packaged and browser checks passed. Screen labels depend on the wording and layout of the installed CLI. Unknown prompts still have the full terminal available.
<!-- SECTION:FINAL_SUMMARY:END -->
