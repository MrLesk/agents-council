---
id: TASK-31.6
title: Choose a project or No folder for Council chats and their terminals
status: Done
assignee:
  - '@Codex'
created_date: '2026-12-12 21:42'
updated_date: '2026-12-12 21:58'
labels: []
dependencies: []
parent_task_id: TASK-31
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
The web server currently locks every agent to the directory it was started in. Alex wants to move between projects in the sidebar and also change the project of a single conversation without restarting Council. All three interactive CLIs in one conversation should share a working directory. Keep the existing terminal-only launch method.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Add and select existing local folders or No folder from the sidebar, show the selected project's chats in a fresh view and remember the choice across restarts. Other chats keep running.
- [x] #2 Let the user move the current chat, preserving messages, draft, agent choices and settings. Replace only idle live sessions with fresh terminals in the destination, rejecting invalid paths, stale selections or pending work.
- [x] #3 All three CLI launches, including model changes, use the chosen directory. No folder starts outside project directories in separate working space for each chat. Preserve previous project history and links.
- [x] #4 Verify the real working directories and the local browser flow. Cover isolation, persistence and failure cases with automated tests and document the new behavior.
- [x] #5 When a CLI asks to trust a recognized project or No folder directory, let the user accept or refuse in Council. Send only the selected decision to that exact terminal and leave unclear prompts to the user.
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
Keep a local project list with the last selection and reuse the per-folder transcript directories. Use a project path or null on each chat. No folder gets an initially empty working directory per chat because terminal processes always have a current directory. Validate paths before use. Switch from the sidebar into a new room without touching existing sessions. Let the chat picker move the current room and its saved transcript, with explicit confirmation and a check of every live run before replacing idle sessions as a group. Keep drafts and never replay prior work. Provide a same-origin local directory picker and path field, verify all three CLIs, exercise browser layouts and update guides.

Alex asked to keep all folder trust decisions manual, including for No folder. Provide Accept and Refuse actions with the displayed agent and path, confirm the live menu selection before sending Enter and handle dismissal without retry or cross-agent input. Verify the decision flow, then restart the updated local Council without restoring sessions as requested.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Added a sidebar project list, folder picker and per-chat control. The local server saves project paths and the last choice, keeps transcripts in their existing per-project directories and uses a separate directory for each No folder chat. A move checks every active session before launching replacements and moving the transcript. A failed replacement leaves current sessions attached.

Verified the three installed interactive CLIs with local process inspection. Each used the same test project with a space in its path, then the same private chat directory, then the original project again. Claude Code and Antigravity requested trust for each new directory. No model prompts were sent. The first six project tests passed with the full suite, including a missing directory, pending work, stale IDs, failed launch, saved links and a model switch.

Alex chose to stop all six sessions. Confirmed no pending copies and stopped the six Council-owned processes and the old server. The updated server should start without agents.

Confirmed the real Claude Code and Antigravity trust panels on desktop and phone layouts in independent empty test folders. Refuse closed each installed CLI separately without posting a message. The installed Codex CLI did not request trust. Offline pseudo-terminals verified Accept and Refuse on all three menus, different default selections, stale decisions and a new prompt before confirmation. No future approval is automatic.

A fast phone test exposed an input race where a folder listing could overwrite a pasted path. After fixing it, 12 rapid switches and a complete browser run passed. The flow covered manual paths, browsing, invalid input, draft preservation, three separate decisions, no duplicates, busy blocking, cancelled moves, project changes and refresh.

Verified 52 tests and 434 assertions, typecheck, format check, lint, diff check, compiled CLI and smoke checks. Two pre-existing broken symlinks in .agent/skills still appear in Biome. Updated README, DEVELOPMENT and terminal and UI guides. The standalone server is running on 5123. Verified two existing chats and no running agents. No history migration is needed.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Council can now switch projects or move a conversation and its idle participants to a different folder. All terminal launches use the chat’s working directory. No folder starts each chat in a separate local directory and retains the files agents create. The last choice and project list are stored locally, alongside existing transcript directories. The chat offers per-agent Accept and Refuse when Council can verify the folder and CLI menu. Unrecognized or wider trust requests stay in the native terminal. Verified the three installed CLIs, responsive browser flow, 52 tests and compiled build. All six earlier sessions were stopped as requested.
<!-- SECTION:FINAL_SUMMARY:END -->
