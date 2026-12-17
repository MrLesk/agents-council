import "../../../../agents/registry";
import { expect, test } from "bun:test";
import { ArrowRight, X } from "lucide-react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  AgentInfo,
  Alert,
  Button,
  Dialog,
  IconButton,
  MenuItem,
  Message,
  Popover,
  RadioOption,
  Receipt,
  SelectField,
  TextField,
} from "./index";

test("controls only submit a form when explicitly requested and keep accessible labels", () => {
  const view = renderToStaticMarkup(
    <form>
      <TextField label="Folder" defaultValue="/work" />
      <Button disabled>Cancel</Button>
      <IconButton label="Close" icon={X} size="compact" />
      <IconButton label="Continue" icon={ArrowRight} type="submit" title="Open folder" />
      <MenuItem selected>Project</MenuItem>
    </form>,
  );
  expect(view.match(/type="button"/g)).toHaveLength(3);
  expect(view.match(/type="submit"/g)).toHaveLength(1);
  expect(view).toContain('aria-label="Folder"');
  expect(view).toContain('aria-label="Close" title="Close"');
  expect(view).toContain('aria-label="Continue" title="Open folder"');
  expect(view).toContain('disabled=""');
  expect(view).toContain('aria-current="true"');
  expect(view).toContain("selected-mark");
});

test("labeled form controls preserve native selection, grouping and disabled states", () => {
  const view = renderToStaticMarkup(
    <>
      <SelectField label="Reasoning" defaultValue="high" disabled>
        <option value="low">Low</option>
        <option value="high">High</option>
      </SelectField>
      <RadioOption name="mode" label="Discuss" description="Agents can respond once." defaultChecked />
      <RadioOption name="mode" label="Independent" description="Agents answer separately." />
    </>,
  );
  expect(view).toContain("Reasoning<select");
  expect(view).toContain('disabled=""');
  expect(view).toContain('value="high" selected=""');
  expect(view.match(/name="mode"/g)).toHaveLength(2);
  expect(view.match(/checked=""/g)).toHaveLength(1);
  expect(view).toContain("Agents answer separately.");
});

test("popover triggers have separate targets and closed panels have no active content", () => {
  const view = renderToStaticMarkup(
    <>
      <Popover label="Settings" trigger="Options">
        {() => <MenuItem>Reset</MenuItem>}
      </Popover>
      <Receipt agent="claude" state="queued" label="Claude Code · Waiting">
        {() => <AgentInfo agent="claude" status="Waiting" />}
      </Receipt>
    </>,
  );
  const targets = Array.from(view.matchAll(/popovertarget="([^"]+)"/gi), (match) => match[1]);
  expect(new Set(targets).size).toBe(2);
  for (const id of targets) expect(view).toContain(`id="${id}"`);
  expect(view).not.toContain("Reset");
  expect(view).not.toContain('class="agent-info"');
  expect(view).toContain('aria-label="Claude Code · Waiting"');
});

test("dialogs use a visible title and alerts only show dismiss controls when requested", () => {
  const view = renderToStaticMarkup(
    <Dialog title="Choose a folder" closeLabel="Close folder picker" onDismiss={() => {}}>
      <Alert>Can’t open folder</Alert>
      <Alert onDismiss={() => {}} dismissLabel="Dismiss warning">
        Try again
      </Alert>
    </Dialog>,
  );
  const id = view.match(/aria-labelledby="([^"]+)"/)?.[1];
  expect(view).toContain(`<h2 id="${id}">Choose a folder</h2>`);
  expect(view).toContain('aria-label="Close folder picker"');
  expect(view.match(/role="alert"/g)).toHaveLength(2);
  expect(view.match(/<button/g)).toHaveLength(2);
  expect(view).toContain('aria-label="Dismiss warning"');
});

test("message authors, actions and delivery markers share the same structure across agents", () => {
  const view = renderToStaticMarkup(
    <>
      <Message>Question</Message>
      <Message
        agent="codex"
        id="answer"
        actions={<Button>Reply</Button>}
        receipts={
          <Receipt agent="agy" state="read" label="Read by Antigravity">
            {() => null}
          </Receipt>
        }
      >
        Answer
      </Message>
    </>,
  );
  expect(view).toContain('aria-label="You"');
  expect(view.match(/class="byline"/g)).toHaveLength(1);
  expect(view).toMatch(/Codex.*Reply.*Answer.*Read by Antigravity/);
  expect(view.match(/class="receipts"/g)).toHaveLength(1);
});
