import { AgentMark, Button, CouncilMark, DeliveryIcon, Dialog, Disclosure, MenuItem } from "../library";
import { CircleHelp, MessageCircle, Plus, SquarePen, Users } from "lucide-react";
import { useState } from "react";
import { nameOf, type Workspace } from "../../../../core/protocol";
import type { Send } from "../hooks/useCouncil";
import { Projects } from "./Projects";

interface Props {
  workspace: Workspace;
  menu: boolean;
  connected: boolean;
  send: Send;
  back: () => void;
}

export function Sidebar({ workspace, menu, connected, send, back }: Props) {
  const { room, rooms } = workspace;
  const [showHelp, setShowHelp] = useState(false);
  const recent = rooms.filter((r) => r.name || r.id !== room.id);
  return (
    <aside className={menu ? "visible" : ""}>
      <div className="brand">
        <CouncilMark />
        Agents Council
      </div>
      <Button
        variant="accent"
        className="new-chat"
        disabled={!connected}
        onClick={() => {
          back();
          send({ type: "create" });
        }}
      >
        <SquarePen />
        New chat
      </Button>
      <Projects key={room.id + room.project} placement="sidebar" workspace={workspace} send={send} back={back} />
      <div className="section-label">Recent chats</div>
      <nav className="councils" aria-label="Recent chats">
        {!recent.length && <p className="no-chats">No recent chats</p>}
        {recent.map((r) => {
          const title = r.name || r.members.map((a) => nameOf(a)).join(", ");
          return (
            <MenuItem
              key={r.id}
              selected={r.id === room.id}
              title={title}
              onClick={() => {
                back();
                if (r.id !== room.id) send({ type: "select", room: r.id });
              }}
            >
              <span>{title}</span>
              <small>
                {r.members.map((agent) => (
                  <AgentMark key={agent} agent={agent} />
                ))}
              </small>
            </MenuItem>
          );
        })}
      </nav>
      <div className="side-bottom">
        <Button variant="quiet" onClick={() => setShowHelp(true)}>
          <CircleHelp />
          How it works
        </Button>
      </div>
      {showHelp && (
        <Dialog title="How it works" className="help" onDismiss={() => setShowHelp(false)} closeLabel="Close help">
          <div className="help-body">
            <p>Ask several AI agents the same question and compare their answers.</p>
            <ul className="help-actions">
              <li>
                <MessageCircle />
                <div>
                  <strong>Ask your first question</strong>
                  <p>
                    Press <strong>Enter</strong> to pick who to ask. <strong>Shift + Enter</strong> adds a new line.
                  </p>
                </div>
              </li>
              <li>
                <Plus />
                <div>
                  <strong>Invite another agent</strong>
                  <p>
                    Choose <strong>Summon</strong> by the message box or <strong>+</strong> at the top of the chat.
                  </p>
                </div>
              </li>
              <li>
                <Users />
                <div>
                  <strong>Choose who answers</strong>
                  <p>
                    Pick a name under <strong>To</strong>. Everyone in the chat can still see your message and files.
                  </p>
                </div>
              </li>
            </ul>
            <Disclosure group="help-topic" title="How do I ask about part of an answer?">
              <p>
                Select a passage and choose <strong>Quote</strong>. Edit it in your message and check{" "}
                <strong>To</strong> before sending.
              </p>
              <p>Use the reply arrow to ask the author a follow-up question.</p>
            </Disclosure>
            <Disclosure group="help-topic" title="How can I tell who read a message?">
              <p>Check the icons below each message.</p>
              <p className="help-status">
                <DeliveryIcon state="queued" /> Waiting to send. Select the clock to cancel.
              </p>
              <p className="help-status">
                <DeliveryIcon state="sent" /> Sent.
              </p>
              <p className="help-status">
                <DeliveryIcon state="read" /> Read, even if the agent didn’t reply.
              </p>
            </Disclosure>
            <Disclosure group="help-topic" title="Can agents see each other’s answers?">
              <p>
                Yes. Open <strong>⋯ Chat options</strong> to choose when.
              </p>
              <p>
                <strong>Discuss together</strong> lets agents see each other’s answers right away and respond once.
                Extra replies may count toward your usage limit.
              </p>
              <p>
                <strong>Answer independently</strong> shares answers when you send your next message.
              </p>
            </Disclosure>
            <Disclosure group="help-topic" title="How do I share a file?">
              <p>
                Drop a file here or use the paperclip. Everyone in the chat gets a copy when you send. Deleting the chat
                keeps your original file.
              </p>
            </Disclosure>
            <Disclosure group="help-topic" title="Do I need a project folder?">
              <p>
                No. Use the button above the message box to choose <strong>No folder</strong>, a recent project or{" "}
                <strong>Open folder…</strong>.
              </p>
              <p>To move a chat, choose the folder under its title. Your files stay in place.</p>
            </Disclosure>
            <Disclosure group="help-topic" title="What does folder access allow?">
              <p>
                Check the folder name above the message box. <strong>Accept</strong> lets that agent read, change and
                run files there. <strong>Refuse</strong> stops that agent.
              </p>
              <p>For other requests, select the key at the top of the chat.</p>
            </Disclosure>
            <Disclosure group="help-topic" title="How do I change an agent’s model?">
              <p>
                Select the agent’s picture at the top of the chat or the sliders in <strong>Summon</strong>.
              </p>
              <p>
                Choose a <strong>Model</strong>. If available, use <strong>Reasoning</strong> to set how much effort it
                spends on each answer.
              </p>
              <p>If there are no sliders, open the agent’s terminal to change its model.</p>
              <p>New chats use your last choice for each agent. Other chats keep their own settings.</p>
            </Disclosure>
            <Disclosure group="help-topic" title="Where are my chats saved?">
              <p>
                On this computer. Choose a project to see its <strong>Recent chats</strong>.
              </p>
              <p>After you reopen Council, use the reply arrow to remind an agent of an earlier message.</p>
              <p>
                Use <strong>⋯ Chat options</strong> to export the chat or copy its file path.
              </p>
            </Disclosure>
          </div>
        </Dialog>
      )}
    </aside>
  );
}
