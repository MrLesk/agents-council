import {
  AgentInfo,
  AgentLabel,
  Avatar,
  Button,
  IconButton,
  MenuItem,
  MenuLabel,
  Popover,
  TypingIndicator,
} from "../library";
import { useState } from "react";
import type { Send } from "../hooks/useCouncil";
import { ModelPicker, hasSettings } from "./ModelPicker";
import { ArrowUp, SlidersHorizontal, Plus, SquareTerminal, KeyRound } from "lucide-react";
import {
  effortNames,
  profile,
  posts,
  nameOf,
  agentNames,
  type Agent,
  type Room,
  type Slot,
} from "../../../../core/protocol";

export function waiting(room: Room, agent: Agent) {
  for (const turn of room.turns) {
    const reply = posts(turn).find((r) => r.agent === agent && r.status === "waiting");
    if (reply) return { turn, reply };
  }
}

const notices = {
  hooks: "Review scripts",
  folder: "Folder access",
  login: "Sign in",
  setup: "Finish setup",
  approval: "Review request",
  choice: "Choose an option",
  switching: "Selecting model…",
  model: "Check model",
  busy: "Working…",
};

export function needsReview(room: Room, slot: Slot) {
  if (!slot.run || slot.ready || slot.starting || slot.attention === "busy" || slot.attention === "switching")
    return false;
  const pending = waiting(room, slot.agent);
  return !!slot.attention || !pending || !!pending.reply.needsEnter;
}

function activity(room: Room, slot: Slot) {
  if (!slot.member || !slot.run || slot.starting || slot.ready || slot.error) return;
  if (slot.attention && slot.attention !== "busy") return;
  const pending = waiting(room, slot.agent);
  if (!pending || pending.reply.needsEnter) return;
  const { turn, reply } = pending;
  // A directed message also goes to observers. Peer reviews may end silently.
  if (turn.followUps?.includes(reply)) return reply.text?.trim() ? "replying" : "reviewing";
  if (turn.to && !turn.to.includes(slot.agent)) return "reading";
  return reply.text?.trim() ? "replying" : "thinking";
}

export function ReplyActivity({ room }: { room: Room }) {
  const active = room.slots.flatMap((slot) => {
    const state = activity(room, slot);
    return state === "thinking" || state === "replying" ? [{ agent: slot.agent, state }] : [];
  });
  function describe(phase: "thinking" | "replying") {
    const group = active.filter(({ state }) => state === phase).map(({ agent }) => agent);
    return group.length ? `${agentNames(group)} ${group.length === 1 ? "is" : "are"} ${phase}` : "";
  }
  const label = [describe("thinking"), describe("replying")].filter(Boolean).join(" · ");

  return <TypingIndicator agents={active.map(({ agent }) => agent)} label={label} />;
}

export function memberState(room: Room, slot: Slot) {
  if (!slot.run) return "";
  if (slot.starting) return "Joining…";
  if (slot.ready) return "Ready";
  const state = activity(room, slot);
  if (state) return `${state.charAt(0).toUpperCase()}${state.slice(1)}…`;
  if (slot.attention) return notices[slot.attention];
  return "Needs your input";
}

export interface MemberActions {
  send: Send;
  room: Room;
  open: (agent: Agent) => void;
  summon: (agents: Agent[]) => void;
  setup: (slot: Slot) => void;
}

export function OpenTerminalAction({
  agent,
  open,
  close,
}: {
  agent: Agent;
  open: (agent: Agent) => void;
  close: () => void;
}) {
  return (
    <MenuItem
      onClick={() => {
        close();
        open(agent);
      }}
    >
      <SquareTerminal /> Open terminal
    </MenuItem>
  );
}

export function Choices({
  room,
  send,
  slots,
  select,
  sending = false,
}: {
  room: string;
  send: Send;
  slots: Slot[];
  select: (agents: Agent[]) => void;
  sending?: boolean;
}) {
  const [editing, setEditing] = useState<Agent>();
  const slot = slots.find((s) => s.agent === editing);
  if (slot) return <ModelPicker room={room} send={send} slot={slot} close={() => setEditing(undefined)} />;
  const installed = slots.filter(({ agent }) => !profile(agent).unavailable);
  const Icon = sending ? ArrowUp : Plus;
  const group = installed.length === slots.length ? "all" : "installed agents";
  return (
    <>
      <MenuLabel>{sending ? "Send to" : "Add to chat"}</MenuLabel>
      {slots.map(({ agent, preferences }) => {
        const { unavailable, models } = profile(agent);
        const label = `Model and reasoning for ${nameOf(agent)}`;
        const details =
          preferences &&
          [models?.[preferences.model], effortNames[preferences.effort] ?? preferences.effort]
            .filter(Boolean)
            .join(" · ");
        return (
          <div key={agent} className="agent-choice">
            <MenuItem disabled={unavailable} onClick={() => select([agent])}>
              <AgentLabel agent={agent} detail={unavailable ? "Command not found" : details} />
              <Icon />
            </MenuItem>
            {!unavailable && hasSettings(agent) && (
              <IconButton icon={SlidersHorizontal} label={label} onClick={() => setEditing(agent)} />
            )}
          </div>
        );
      })}
      {installed.length > 1 && (
        <MenuItem onClick={() => select(installed.map((s) => s.agent))} tone="accent">
          <Icon />
          {sending ? `Send to ${group}` : `Summon ${group}`}
        </MenuItem>
      )}
    </>
  );
}

export function Summon({
  room,
  summon,
  send,
  compact = false,
}: Pick<MemberActions, "room" | "summon" | "send"> & { compact?: boolean }) {
  const available = room.slots.filter((slot) => !slot.member);
  if (!available.length) return null;
  return (
    <Popover
      variant={compact ? "icon" : "plain"}
      className={compact ? "add-person" : "summon"}
      align={compact ? "right" : "left"}
      label="Summon agents"
      trigger={
        <>
          <Plus />
          {!compact && <span>Summon</span>}
        </>
      }
    >
      {(close) => (
        <Choices
          room={room.id}
          send={send}
          slots={available}
          select={(agents) => {
            close();
            summon(agents);
          }}
        />
      )}
    </Popover>
  );
}

export function Members({ room, open, summon, setup, send }: MemberActions) {
  const members = room.slots.filter((s) => s.member);
  const pending = members.filter((s) => needsReview(room, s) && !s.trustPath);
  const first = pending[0];
  return (
    <div className="members">
      {first && (
        <Button
          variant="bare"
          className="setup-link"
          title={`${nameOf(first.agent)} · ${memberState(room, first)}`}
          onClick={() => setup(first)}
        >
          <KeyRound />
          {pending.length > 1 ? `${pending.length} requests` : memberState(room, first)}
        </Button>
      )}
      {members.map((slot) => {
        const { agent } = slot;
        const label = memberState(room, slot);
        const review = needsReview(room, slot);
        return (
          <Popover
            key={agent}
            className="profile-trigger"
            label={label ? `${nameOf(agent)} · ${label}` : nameOf(agent)}
            trigger={
              <Avatar
                agent={agent}
                status={slot.run ? (slot.ready ? "ready" : review ? "attention" : "busy") : undefined}
              />
            }
          >
            {(close) => (
              <>
                <AgentInfo agent={agent} status={label} />
                {review && (
                  <MenuItem
                    onClick={() => {
                      close();
                      setup(slot);
                    }}
                  >
                    <KeyRound />
                    View request
                  </MenuItem>
                )}
                <ModelPicker
                  key={`${room.id}-${slot.run}-${slot.preferences?.model}-${slot.preferences?.effort}`}
                  slot={slot}
                  room={room.id}
                  send={send}
                  close={close}
                />
                <OpenTerminalAction agent={agent} open={open} close={close} />
              </>
            )}
          </Popover>
        );
      })}
      {!!members.length && <Summon room={room} summon={summon} send={send} compact />}
    </div>
  );
}
