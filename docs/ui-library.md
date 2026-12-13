# Council UI library

Use [the library](../src/interfaces/chat/ui/library/index.ts) for controls, agent identities and message content. Screens in [components](../src/interfaces/chat/ui/components) own the chat state and decide what actions do.

## Try it locally

Run `bun run ui:catalog` from the project root and open `dist/ui-library.html`. The [catalog](../src/interfaces/chat/ui/catalog/main.tsx) renders the same conversation, composer, profiles and settings as Council. It uses sample data. Messages stay in the page, file attachments show their name and size, and no agent starts. Reload to reset the examples.

The catalog builds separately from Council. Rebuild it after changing a component. Only the app needs a server restart to load new UI code.

## Pick a component

| Need | Components |
| --- | --- |
| An action | `Button`, `IconButton`, `CopyButton` |
| A menu or picker | `Popover`, `MenuLabel`, `MenuItem` |
| A form | `TextField`, `SelectField`, `RadioOption` |
| Help, errors or a decision | `Disclosure`, `Alert`, `Dialog` |
| Council or agent identity | `CouncilMark`, `AgentMark`, `AgentLabel`, `Avatar`, `AgentInfo` |
| Delivery and activity | `DeliveryIcon`, `Receipt`, `TypingIndicator` |
| Chat content | `Message`, `ReplyText`, `ReplyPreview`, `Attachments` |
| A draft | `MessageInput`, `FilePicker` |

Import from `../library` in a screen. The app already loads [the library styles](../src/interfaces/chat/ui/library/index.css) through `styles.css`.

```tsx
import { X } from "lucide-react";
import { Button, IconButton, SelectField } from "../library";

<SelectField label="Model" value={model} onChange={(event) => setModel(event.target.value)}>
  <option value="">Default</option>
  {options}
</SelectField>
<Button variant="primary" onClick={save}>Save</Button>
<IconButton icon={X} label="Close settings" onClick={close} />
```

- Buttons default to `type="button"`. Set `type="submit"` for a form submission. An icon button requires a label and uses it as the tooltip unless you pass a separate title.
- Use `primary` for the main action, `accent` for navigation, `plain` for a standard action, `quiet` for a secondary action and `danger` for a destructive action. Reserve `bare` for a trigger with its own visual treatment, such as an avatar. Use `size="small"` in tight rows and `size="compact"` for inline actions.
- A `Popover` passes a close function to its children. Call it when choosing an item. Use `selected` on a `MenuItem` for the check mark and accessible current state.
- Mount a `Dialog` while it is open. Its close button and Escape both call `onDismiss`. The browser manages keyboard focus.
- Pass `agent` to `Message` for an agent reply. Omit it for a user message. Use `ReplyText` for agent Markdown and its `excerpt` mode inside buttons.
- Use the existing [Members](../src/interfaces/chat/ui/components/Members.tsx), [Composer](../src/interfaces/chat/ui/components/Composer.tsx) and [Projects](../src/interfaces/chat/ui/components/Projects.tsx) when a screen needs the complete interaction.

## Change a shared style

[Tokens](../src/interfaces/chat/ui/library/tokens.css) are named CSS values for colors, text, spacing, corners and control sizes. Each agent sets `--tone` once for its messages, icons and previews. Keep shared rules beside the library components. Keep screen layout in `styles.css` and print overrides in `print.css`.

For a new variant, add it to the existing component, show it in the catalog and cover its behavior in a test. Run `bun test src/interfaces/chat/ui`, `bun run typecheck` and `bun run format:check`. Check the example at desktop and phone widths, then use Tab, Enter and Escape to check focus and dismissal.
