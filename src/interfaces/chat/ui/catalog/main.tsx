import { agentIds } from "../../../../agents/registry";
import { ChevronDown, RotateCcw, SquarePen, Trash2 } from "lucide-react";
import { useState } from "react";
import { createRoot } from "react-dom/client";
import { nameOf, type Agent, type Room } from "../../../../core/protocol";
import { SharingOptions } from "../components/ChatOptions";
import { appendQuote, type Draft } from "../components/Composer";
import { Conversation } from "../components/Conversation";
import { Members } from "../components/Members";
import type { Send } from "../hooks/useCouncil";
import {
  AgentInfo,
  Alert,
  Button,
  CouncilMark,
  Dialog,
  Disclosure,
  MenuItem,
  MenuLabel,
  Popover,
  Receipt,
  SelectField,
  TextField,
  TypingIndicator,
} from "../library";

const sample: Room = {
  id: "demo",
  name: "Planning a release",
  project: null,
  sharing: "immediate",
  slots: agentIds().map((agent) => ({ agent, member: true, ready: false })),
  turns: [
    {
      id: "question",
      time: Date.now(),
      text: "What should we check before releasing?",
      files: [{ name: "release-notes.md", size: 2432, path: "" }],
      replies: [
        {
          agent: "claude",
          ref: "review",
          status: "complete",
          acknowledged: true,
          receipts: { codex: "read", agy: "sent" },
          text: "Try a **fresh install** and an upgrade. Check that the upgrade keeps saved chats.",
        },
        {
          agent: "codex",
          ref: "tests",
          status: "complete",
          acknowledged: true,
          receipts: { claude: "read", agy: "read" },
          text: "Run the tests and build the app.\n\n```sh\nbun run test\nbun run build\n```",
        },
        {
          agent: "agy",
          ref: "mobile",
          replyTo: "review",
          status: "complete",
          acknowledged: true,
          receipts: { claude: "sent", codex: "read" },
          text: "I’d also check that the project picker fits on a phone.",
        },
      ],
    },
  ],
};

const empty: Draft = { text: "", excluded: [] };
const focus = () => document.getElementById("message")?.focus({ preventScroll: true });

function Catalog() {
  const [room, setRoom] = useState(sample);
  const [draft, edit] = useState(empty);
  const [collapsed, setCollapsed] = useState<ReadonlySet<string>>(new Set());
  const [deleting, setDeleting] = useState(false);
  const [notice, setNotice] = useState("");
  const [reader, setReader] = useState<Agent>("codex");
  const [showActivity, setShowActivity] = useState(true);
  const summon = (added: Agent[]) =>
    setRoom((current) => ({
      ...current,
      slots: current.slots.map((slot) => (added.includes(slot.agent) ? { ...slot, member: true } : slot)),
    }));
  function clear() {
    setRoom({
      ...sample,
      name: "New chat",
      turns: [],
      slots: sample.slots.map((slot) => ({ ...slot, member: false })),
    });
    edit(empty);
    setCollapsed(new Set());
    setDeleting(false);
    focus();
  }

  // This preview has no server. Keep sample messages and file names in memory.
  const send: Send = (command, files) => {
    if (command.type === "configure") {
      setRoom((current) => ({
        ...current,
        slots: current.slots.map((slot) =>
          slot.agent === command.agent ? { ...slot, preferences: command.preferences } : slot,
        ),
      }));
    }
    if (command.type !== "send") return;
    const recipients = command.recipients.map(({ agent }) => agent);
    summon(recipients);
    setRoom((current) => ({
      ...current,
      turns: [
        ...current.turns,
        {
          id: command.turn,
          text: command.text,
          time: Date.now(),
          replyTo: command.replyTo,
          files: files?.map(({ name, size }) => ({ name, size, path: "" })),
          replies: recipients.map((agent) => ({
            agent,
            ref: command.turn + agent,
            status: "complete",
            acknowledged: true,
          })),
        },
      ],
    }));
    edit(empty);
  };
  const members = {
    room,
    send,
    summon,
    open: () => setNotice("Terminals are only available in Council."),
    setup: focus,
  };

  return (
    <div className="catalog">
      <div className="catalog-top">
        <CouncilMark />
        <strong>Agents Council</strong>
        <Button variant="quiet" onClick={() => window.location.reload()}>
          <RotateCcw />
          Reset examples
        </Button>
      </div>
      <h1>UI library</h1>
      <p>Try the controls in a sample chat. Everything stays on this page.</p>
      {notice && (
        <div className="example-alert">
          <Alert onDismiss={() => setNotice("")}>{notice}</Alert>
        </div>
      )}
      <div className="examples">
        <div className="examples-list">
          <section>
            <h2>Actions</h2>
            <div className="examples-row">
              <Button variant="accent" onClick={clear}>
                <SquarePen /> New chat
              </Button>
              <Popover
                variant="plain"
                label="Examples"
                align="left"
                trigger={
                  <>
                    Examples <ChevronDown />
                  </>
                }
              >
                {(close) => (
                  <>
                    <MenuLabel>Sample chats</MenuLabel>
                    <MenuItem
                      onClick={() => {
                        setRoom(sample);
                        edit(empty);
                        setCollapsed(new Set());
                        close();
                      }}
                    >
                      Planning a release
                    </MenuItem>
                    <MenuItem
                      onClick={() => {
                        close();
                        clear();
                      }}
                    >
                      Empty chat
                    </MenuItem>
                  </>
                )}
              </Popover>
              <Button variant="danger" disabled={!room.turns.length} onClick={() => setDeleting(true)}>
                <Trash2 /> Clear
              </Button>
            </div>
            {deleting && (
              <Dialog title="Clear the sample chat?" closeLabel="Close dialog" onDismiss={() => setDeleting(false)}>
                <p>You can restore the examples at any time.</p>
                <div className="examples-row">
                  <Button variant="quiet" onClick={() => setDeleting(false)}>
                    Cancel
                  </Button>
                  <Button variant="danger" onClick={clear}>
                    Clear chat
                  </Button>
                </div>
              </Dialog>
            )}
          </section>
          <section>
            <h2>Colors</h2>
            <div className="example-colors">
              {["accent", "claude", "codex", "agy", "blue", "green", "danger", "muted"].map((token) => (
                <div key={token}>
                  <span style={{ backgroundColor: `var(--${token})` }} />
                  --{token}
                </div>
              ))}
            </div>
          </section>
          <section className="chat-options">
            <h2>Chat settings</h2>
            <TextField
              label="Chat name"
              value={room.name}
              onChange={(e) => setRoom({ ...room, name: e.target.value })}
            />
            <SharingOptions selected={room.sharing} onChange={(sharing) => setRoom({ ...room, sharing })} />
          </section>
          <section>
            <h2>Delivery and activity</h2>
            <SelectField label="Agent" value={reader} onChange={(event) => setReader(event.target.value as Agent)}>
              {agentIds().map((agent) => (
                <option key={agent} value={agent}>
                  {nameOf(agent)}
                </option>
              ))}
            </SelectField>
            <div className="examples-receipts">
              {(
                [
                  ["queued", "Waiting"],
                  ["sent", "Sent"],
                  ["read", "Read"],
                  ["attention", "Check"],
                ] as const
              ).map(([state, label]) => (
                <div key={state}>
                  <Receipt agent={reader} state={state} align="center" label={`${nameOf(reader)} · ${label}`}>
                    {() => <AgentInfo agent={reader} status={label} />}
                  </Receipt>
                  {label}
                </div>
              ))}
            </div>
            {showActivity && (
              <TypingIndicator agents={["claude", "agy"]} label="Claude Code and Antigravity are replying" />
            )}
            <div className="examples-row">
              <Button size="small" onClick={() => setShowActivity(!showActivity)}>
                {showActivity ? "Hide" : "Show"} activity
              </Button>
              <Button
                size="small"
                variant="quiet"
                onClick={() => setNotice("Couldn’t open this folder. Check the path and try again.")}
              >
                Show alert
              </Button>
            </div>
            <Disclosure title="What can I try?">
              <p>
                Reply to a message, attach a file or start a new chat. Choose an agent’s profile to try model settings.
                The preview never starts an agent.
              </p>
            </Disclosure>
          </section>
        </div>
        <section className="examples-chat">
          <div className="examples-heading">
            <h2>{room.name || "New chat"}</h2>
            <Members {...members} />
          </div>

          <Conversation
            {...members}
            terminal={{ current: null }}
            draft={draft}
            edit={edit}
            back={focus}
            collapsed={collapsed}
            onCollapse={setCollapsed}
            quote={(agent, text) => {
              edit(appendQuote(draft, room.slots, agent, text));
              focus();
            }}
          />
        </section>
      </div>
    </div>
  );
}

const root = document.getElementById("catalog");
if (root) createRoot(root).render(<Catalog />);
