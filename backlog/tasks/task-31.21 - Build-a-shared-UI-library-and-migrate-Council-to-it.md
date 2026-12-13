---
id: TASK-31.21
title: Build a shared UI library and migrate Council to it
status: Done
assignee:
  - '@codex'
created_date: '2026-12-13 12:00'
updated_date: '2026-12-13 12:16'
labels: []
dependencies: []
modified_files:
  - DEVELOPMENT.md
  - docs/ui-spec.md
  - docs/ui-library.md
  - package.json
  - src/interfaces/chat/ui/app.tsx
  - src/interfaces/chat/ui/styles.css
  - src/interfaces/chat/ui/components/ChatOptions.tsx
  - src/interfaces/chat/ui/components/Composer.tsx
  - src/interfaces/chat/ui/components/Conversation.tsx
  - src/interfaces/chat/ui/components/Members.tsx
  - src/interfaces/chat/ui/components/ModelPicker.tsx
  - src/interfaces/chat/ui/components/Projects.tsx
  - src/interfaces/chat/ui/components/Sidebar.tsx
  - src/interfaces/chat/ui/components/TerminalView.tsx
  - src/interfaces/chat/ui/components/Transcript.tsx
  - src/interfaces/chat/ui/catalog/catalog.css
  - src/interfaces/chat/ui/catalog/index.html
  - src/interfaces/chat/ui/catalog/main.tsx
  - src/interfaces/chat/ui/library/Attachments.tsx
  - src/interfaces/chat/ui/library/Controls.tsx
  - src/interfaces/chat/ui/library/CopyButton.tsx
  - src/interfaces/chat/ui/library/Marks.tsx
  - src/interfaces/chat/ui/library/Messages.tsx
  - src/interfaces/chat/ui/library/Popover.tsx
  - src/interfaces/chat/ui/library/ReplyText.test.tsx
  - src/interfaces/chat/ui/library/ReplyText.tsx
  - src/interfaces/chat/ui/library/Surfaces.tsx
  - src/interfaces/chat/ui/library/agents.css
  - src/interfaces/chat/ui/library/controls.css
  - src/interfaces/chat/ui/library/index.css
  - src/interfaces/chat/ui/library/index.ts
  - src/interfaces/chat/ui/library/library.test.tsx
  - src/interfaces/chat/ui/library/messages.css
  - src/interfaces/chat/ui/library/surfaces.css
  - src/interfaces/chat/ui/library/tokens.css
parent_task_id: TASK-31
type: enhancement
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Give the chat, project picker, sidebar, agent menus and terminal one set of reusable React controls and styles. Make the components easy to discover and reuse.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Shared controls, typography, spacing, colors and agent identities have one source of truth.
- [x] #2 All current Council screens use the library and preserve their keyboard, mobile and desktop behavior.
- [x] #3 Real component examples and regression checks make the library easy to reuse.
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
1. Inventory controls and capture the current behavior.
2. Extract design tokens and React components. Migrate each screen.
3. Add a local catalog, usage notes and tests. Verify desktop, mobile, keyboard and packaged builds without restarting the live app.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Moved controls, forms, overlays, agent identities, delivery, messages and attachments into the React library. All 26 exported components have consumers in the app. A single Button renders the native button across all ten UI modules. Shared CSS variables cover the palette, typography, spacing and sizes. Added an offline catalog and component guide.

Validation passed for bun run typecheck, bun run format:check, bun run lint, git diff --check, bun run ui:catalog, the production compile, the packaged smoke checks and all 85 tests with 747 assertions. Biome still reports two existing broken links in .agent/skills.

Isolated Chromium and WebKit checks covered the catalog, chat, project picker, attachments, model selection, help, reply sharing, copy fallback, print view, collapsing both ends of a long reply, and terminal actions at desktop and phone widths down to 320px. The catalog made no network requests. Browser tests used local test programs.

A delayed folder lookup left the draft without focus on 3 of 40 WebKit runs. Closing the dialog before returning focus passed 40 of 40 attempts in each engine. Installed the tested binary for the next restart. The server and all six running child processes stayed active.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Council uses one shared React UI library and consistent styles across the app. Run bun run ui:catalog to rebuild the offline preview. Automated checks and desktop and mobile browser tests passed. No dependencies, storage format or CLI contracts changed. The new UI will appear after the next server restart.
<!-- SECTION:FINAL_SUMMARY:END -->
