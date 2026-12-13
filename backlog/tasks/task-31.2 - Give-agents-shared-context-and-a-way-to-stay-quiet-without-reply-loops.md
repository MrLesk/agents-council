---
id: TASK-31.2
title: Give agents shared context and a way to stay quiet without reply loops
status: Done
assignee:
  - '@Codex'
created_date: '2026-12-12 14:55'
updated_date: '2026-12-12 15:11'
labels: []
dependencies: []
parent_task_id: TASK-31
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
The old prompt asks every CLI for an answer, even when the user greets a different agent. The participating CLIs lack context about the Council and each other’s answers. The chat needs useful contributions and a hard limit on exchanges.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 The CLI prompt identifies the agent and intended recipients, explains the terminal-only council, and tells the agent when to reply or acknowledge silently.
- [x] #2 Acknowledgements with no body finish normally, show a read receipt and leave the agent available without creating an empty row.
- [x] #3 Agents receive attributed peer contributions within the agreed audience and timing, with bounded context and a hard stop enforced by the application.
- [x] #4 Verify the rules with automated tests and offline terminals. Document behavior and limitations and update the approved preview while retaining saved chats.
- [x] #5 Each chat has an independent sharing choice, defaulting to Immediately, with With my next message as the other option. Save the choice with the chat.
- [x] #6 All participants see the user message and whom it addresses. A user or agent can reply to a specific agent post and see the original author and excerpt, including after a restart.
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
Alex requested per-chat sharing, immediate by default, visibility for all members even on directed messages, and direct replies by users and agents. Keep To as an address inside the group. Reuse the terminal queue and tag reader to send role-specific instructions for a user message and at most one peer round per participant. Carry bounded, attributed text from completed answers, treating it as quoted context. Ignore observer commentary and unsolicited follow-up text without a valid target. A follow-up cannot trigger another round. Pass remaining updates with later user input. Add validated message references and a per-chat setting to the protocol, saved history and chat UI, including a cancellable reply preview. Keep old files readable. Test both sharing modes, hidden receipts, hard limits, stale targets and restore using offline terminals, exercise desktop and phone flows, update docs, run required checks, and restart the one local preview as requested.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
All current participants now see the human message and address. To marks who should answer. Council suppresses observer text, recognises greetings like “hey Claude”, and accepts acknowledgement plus completion with no body. Reply links for agents must target an actual quoted peer. Primary answers can trigger at most one extra prompt per participant. The next human prompt carries late contributions. Existing transcripts load with default immediate mode and no runnable work.

Ran 27 tests with 238 assertions. Covered silent receipts, untrusted peer text, stable references, old histories, separate settings, targeted delivery, stop conditions, slow agents, permission prompts and a 35-column terminal. Type checking, formatting, lint, compiled command smoke tests and git diff --check passed. Biome still warns about two existing broken links in .agent/skills.

Tested the compiled app in Chromium at desktop and phone widths using isolated offline CLIs. Confirmed Reply, cancellation, preview navigation, targeting, both settings, ordered delivery, a three-agent hard stop and persistence after a restart. Fixed a narrow terminal issue by putting the message ID at the end of the paste. Updated the screenshot, user guide, help and technical notes.

After approval, verified the user's saved transcript against the idle server, restarted the only preview on 127.0.0.1:5123, and reopened the same chat. Verified its messages, profiles, default setting, Summon and Reply on the live page without sending a CLI prompt.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Users can reply to a specific agent post and agents can link short responses to each other. Sharing is per chat and defaults to immediate with a single bounded follow-up round. With my next message avoids extra prompts. Everyone sees directed messages. Saved choice and reply links survive a restart. All 27 tests and desktop and phone browser flows passed. Extra prompts may count toward account usage. Terminal-only operation still depends on CLI behavior and text markers. Live provider replies were not exercised.
<!-- SECTION:FINAL_SUMMARY:END -->
