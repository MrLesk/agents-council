import {
  AgentLabel,
  AgentMark,
  Attachments,
  Button,
  IconButton,
  FilePicker,
  MenuLabel,
  MessageInput,
  MenuItem,
  Popover,
  ReplyPreview,
} from "../library";
import { ArrowUp, ChevronDown, Users } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { messageLimit, nameOf, agentNames, type Agent, type Reply, type Slot } from "../../../../core/protocol";
import type { Send } from "../hooks/useCouncil";
import { Choices, ReplyActivity, Summon, type MemberActions } from "./Members";

export interface Draft {
  text: string;
  files?: File[];
  excluded: Agent[];
  sending?: string;
  replyTo?: { ref: string; previous: Agent[] };
}

export function appendQuote(draft: Draft, slots: Slot[], agent: Agent, text: string): Draft {
  const prefix = draft.text ? `${draft.text}\n\n` : "";
  const others = slots.some((slot) => slot.member && slot.agent !== agent);
  return {
    ...draft,
    text: `${prefix}${nameOf(agent)} wrote\n> ${text.replaceAll("\n", "\n> ")}\n\n`,
    excluded: draft.replyTo ? draft.excluded : others ? [agent] : [],
  };
}

interface Props extends Pick<MemberActions, "room" | "summon"> {
  parent?: Reply;
  send: Send;
  draft: Draft;
  edit: (draft: Draft) => void;
  attach: (files: File[]) => void;
  onSubmit: () => void;
}

function list(slots: Slot[]) {
  return agentNames(slots.map((s) => s.agent));
}

interface AudienceProps {
  members: Slot[];
  selected: Slot[];
  choose: (recipients: Slot[]) => void;
}

function AudienceChoices({ members, selected, choose }: AudienceProps) {
  const [picked, setPicked] = useState<Agent[]>();
  if (picked) {
    const group = members.filter((s) => picked.includes(s.agent));
    return (
      <>
        <MenuLabel>Choose who answers</MenuLabel>
        {members.map(({ agent }) => {
          const active = picked.includes(agent);
          return (
            <MenuItem
              key={agent}
              selected={active}
              aria-pressed={active}
              onClick={() => setPicked(active ? picked.filter((a) => a !== agent) : [...picked, agent])}
            >
              <AgentLabel agent={agent} />
            </MenuItem>
          );
        })}
        <MenuItem tone="accent" disabled={!group.length} onClick={() => choose(group)}>
          Apply
        </MenuItem>
      </>
    );
  }
  return (
    <>
      <MenuLabel>Who should answer?</MenuLabel>
      <MenuItem selected={members.length === selected.length} onClick={() => choose(members)}>
        <Users /> Everyone
      </MenuItem>
      {members.map((slot) => (
        <MenuItem
          key={slot.agent}
          selected={selected.length === 1 && selected.includes(slot)}
          onClick={() => choose([slot])}
        >
          <AgentLabel agent={slot.agent} />
        </MenuItem>
      ))}
      {members.length > 2 && (
        <MenuItem onClick={() => setPicked(selected.length === members.length ? [] : selected.map((s) => s.agent))}>
          <Users /> Choose several…
        </MenuItem>
      )}
      <p>Everyone in this chat can see your message.</p>
    </>
  );
}
function Audience({ members, selected, choose }: AudienceProps) {
  const first = members[0];
  if (!first) return null;
  if (members.length === 1 && selected.length) {
    return <AgentLabel agent={first.agent} />;
  }

  const label = (group: Slot[]) =>
    group.length > 1 && group.length === members.length ? "Everyone" : list(group) || "Choose who answers";
  function option(group: Slot[]) {
    return (
      <>
        {(group.length === members.length && group.length > 1) || group.length > 2 ? (
          <Users />
        ) : (
          group.map((s) => <AgentMark key={s.agent} agent={s.agent} />)
        )}
        <span>{group.length > 2 && group.length < members.length ? `${group.length} agents` : label(group)}</span>
      </>
    );
  }
  return (
    <Popover
      align="left"
      variant="plain"
      size="small"
      className="recipient"
      label={selected.length ? `To ${label(selected)} · Choose who answers` : "Choose who answers"}
      trigger={
        <>
          {option(selected)}
          <ChevronDown />
        </>
      }
    >
      {(close) => (
        <AudienceChoices
          members={members}
          selected={selected}
          choose={(group) => {
            close();
            choose(group);
          }}
        />
      )}
    </Popover>
  );
}

export function Composer({ room, send, draft, edit, summon, parent, onSubmit, attach }: Props) {
  const field = useRef<HTMLTextAreaElement>(null);
  const firstSend = useRef<HTMLButtonElement>(null);
  const members = room.slots.filter((s) => s.member);
  const requests = members.flatMap(({ agent, run, trustPath }) =>
    run && trustPath ? [{ agent, run, path: trustPath }] : [],
  );
  const selected = members.filter((s) => !draft.excluded.includes(s.agent));
  const hasContent = !!draft.text.trim() || !!draft.files?.length;
  const valid = hasContent && draft.text.length <= messageLimit && !draft.sending;
  let hint = "";
  if (draft.text.length > messageLimit) hint = `Shorten your message to ${messageLimit} characters.`;
  else if (draft.sending && draft.files?.length) hint = "Sending files…";
  else if (hasContent && members.length && !selected.length) hint = "Choose who should answer.";
  else if (members.length > 1 && draft.files?.length) hint = "Everyone in this chat can see these files.";
  else if (hasContent && selected.length < members.length) hint = "Everyone in this chat can see your message.";

  useEffect(() => {
    field.current?.focus({ preventScroll: true });
  }, []);

  function choose(recipients: Slot[]) {
    edit({ ...draft, excluded: members.filter((s) => !recipients.includes(s)).map((s) => s.agent) });
    field.current?.focus();
  }

  function submit(slots: Slot[]) {
    if (!valid || !slots.length) return;
    const turn = crypto.randomUUID();
    edit({ ...draft, sending: turn });
    const recipients = slots.map(({ agent, run }) => ({ agent, run }));
    send(
      {
        type: "send",
        room: room.id,
        project: room.project,
        turn,
        text: draft.text,
        recipients,
        replyTo: draft.replyTo?.ref,
      },
      draft.files,
    );
    onSubmit();
    field.current?.focus();
  }

  function submitDraft() {
    if (!valid) return;
    if (!members.length) firstSend.current?.click();
    else submit(selected);
  }

  return (
    <div className="compose-area">
      <ReplyActivity room={room} />
      {requests.length > 0 && (
        <section className="folder-access" aria-label="Folder access">
          <strong>Allow access to this folder?</strong>
          <code>{requests[0]?.path}</code>
          <p>Accept lets the agent read, edit and run files here. Refuse stops the agent.</p>
          {requests.map(({ agent, run, path }) => (
            <div className="folder-bar" key={run}>
              <AgentLabel agent={agent} />
              {[false, true].map((accept) => {
                const action = accept ? "Accept" : "Refuse";
                return (
                  <Button
                    key={action}
                    variant={accept ? "plain" : "quiet"}
                    size="small"
                    aria-label={`${action} folder access for ${nameOf(agent)}`}
                    onClick={() => {
                      send({ type: "trust", room: room.id, run, path, accept });
                      field.current?.focus({ preventScroll: true });
                    }}
                  >
                    {action}
                  </Button>
                );
              })}
            </div>
          ))}
        </section>
      )}
      <div className="composer">
        <ReplyPreview
          post={parent}
          cancel={() => {
            edit({ ...draft, excluded: draft.replyTo?.previous ?? draft.excluded, replyTo: undefined });
            field.current?.focus();
          }}
        />
        <Attachments
          files={draft.files}
          disabled={!!draft.sending}
          remove={(index) => {
            edit({ ...draft, files: draft.files?.filter((_, i) => i !== index) });
            field.current?.focus();
          }}
        />
        <MessageInput
          ref={field}
          id="message"
          value={draft.text}
          readOnly={!!draft.sending}
          aria-label="Message"
          placeholder="Message the council…"
          maxLength={messageLimit}
          onChange={(event) => edit({ ...draft, text: event.target.value })}
          onSend={submitDraft}
        />
        <div className="actions">
          {!!members.length && (
            <div className="address">
              <span className="muted">To</span>
              <Audience {...{ members, selected, choose }} />
            </div>
          )}
          <Summon room={room} summon={summon} send={send} />
          <FilePicker onPick={attach} disabled={!!draft.sending} title="Attach up to 10 files (25 MB total)" />
          {!members.length && valid ? (
            <Popover
              buttonRef={firstSend}
              variant="primary"
              className="submit"
              label="Choose agents to send to"
              trigger={<ArrowUp />}
            >
              {(close) => (
                <Choices
                  room={room.id}
                  send={send}
                  slots={room.slots}
                  sending
                  select={(agents) => {
                    close();
                    submit(room.slots.filter((s) => agents.includes(s.agent)));
                  }}
                />
              )}
            </Popover>
          ) : (
            <IconButton
              icon={ArrowUp}
              variant="primary"
              className="submit"
              disabled={!valid || !selected.length}
              label="Send message"
              title="Send message (Enter)"
              onClick={() => submit(selected)}
            />
          )}
        </div>
      </div>
      <div className="hint" aria-live="polite">
        {hint}
      </div>
    </div>
  );
}
