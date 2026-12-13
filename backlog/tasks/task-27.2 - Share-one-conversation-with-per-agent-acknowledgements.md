---
id: TASK-27.2
title: Share one conversation with per-agent acknowledgements
status: Done
assignee:
  - '@Codex'
created_date: '2026-12-11 23:58'
updated_date: '2026-12-12 00:18'
labels: []
dependencies: []
parent_task_id: TASK-27
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Users want to send one question to selected agents, follow their replies, and switch to the underlying CLI when it needs attention. Backlog and Groma work should stay in the local project.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 The browser offers a shared view and interactive terminal views for the same agents.
- [x] #2 Send to one or more agents and show their replies with separate acknowledgements and completions.
- [x] #3 Preserve raw markers in terminals and handle echoes, redraws and interrupted turns safely.
- [x] #4 Exercise the conversation and terminal flows with tests and in the browser.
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
Render the real terminal in the browser and offer selected recipients in a common conversation. Detect fresh reply markers in rendered terminal lines. Test echoes, redraws and interrupted turns. Check both views in a browser.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Built the browser view with separate agent tabs, per-agent acknowledgements, explicit recipients, quoted replies and interruption handling. An offline Chromium run on the compiled command sent to three PTYs, verified a single-recipient follow-up, checked raw tags, typed directly, reloaded and checked a phone layout.

Added streamed text previews and manual recovery when a paste cannot be verified. Tests cover echo safety, split and stale markers, soft wraps, control characters, partial replies, no automatic Enter on hidden paste, and interrupted turns. Fixed detached terminal resize and late unsubscribe messages found by the browser check. The new shared conversation uses separate CLI turns and user-directed quotes. Direct terminal input stays private to its terminal until explicitly quoted.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Shared and individual views now use the same terminals. Users choose recipients, read per-agent blue checks, inspect raw tags, quote answers and stop tracking. Offline browser and terminal tests passed. A CLI can omit a tag or hide it during redraws, so the raw terminal stays available.
<!-- SECTION:FINAL_SUMMARY:END -->
