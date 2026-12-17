import { agentIds } from "../agents/registry";
import {
  validPreferences,
  posts,
  newReference,
  nextMessageTime,
  type Turn,
  type Reply,
  nameOf,
  roomNameLimit,
  type Agent,
  type Command,
  type Event,
  type Room,
  type Project,
  type Slot,
} from "./protocol";
import { greetedAgent } from "./markers";
import type { History } from "./history";
import { workingDirectory } from "./folders";
import { agentCommand, AgentTerminal } from "./terminal";

// Keep operating system errors and malformed input out of chat alerts.
export function errorMessage(error: unknown, fallback: string) {
  return error instanceof Error && !(error instanceof SyntaxError) && !("code" in error) ? error.message : fallback;
}

function newReply(agent: Agent): Reply {
  return { ref: newReference(), agent, acknowledged: false, status: "queued" };
}

// Both front ends own their own terminals. Only the caller decides when to save a transcript.
export function createCouncil(
  history: History,
  rooms: Room[],
  onChange: (room: Room) => void,
  getCommand: (agent: Agent) => string[] = agentCommand,
  onTerminal?: (run: string, event: Event) => void,
) {
  const newRoom = (project: Project, name = ""): Room => ({
    project,
    id: crypto.randomUUID(),
    sharing: "immediate",
    name,
    slots: agentIds().map((agent) => ({ agent, ready: false, preferences: history.defaults?.[agent] })),
    turns: [],
  });
  const rounds = new Map<Room, () => void>();
  const terminals = new Map<string, AgentTerminal>();

  function changed(room: Room) {
    if (!rooms.includes(room)) return;
    rounds.get(room)?.();
    onChange(room);
  }

  function spawn(room: Room, slot: Slot, project: Project, resolved?: string[]) {
    if (slot.run) throw new Error("This agent is already running.");
    if (slot.preferences && !validPreferences(slot.agent, slot.preferences))
      throw new Error(`Choose a supported model and reasoning level for ${nameOf(slot.agent)} before starting it.`);
    const session = new AgentTerminal(
      slot,
      resolved ?? getCommand(slot.agent),
      workingDirectory(history.cwd({ project, id: room.id }), project === null),
      () => {
        if (room.slots.includes(slot)) changed(room);
      },
      (event) => onTerminal?.(session.run, event),
    );
    terminals.set(session.run, session);
    session.exited.then(() => terminals.delete(session.run));
    return session;
  }

  function launch(room: Room, slot: Slot, resolved?: string[]) {
    try {
      spawn(room, slot, room.project, resolved);
      if (!rooms.includes(room)) rooms.unshift(room);
    } catch (error) {
      slot.error = errorMessage(
        error,
        `Couldn’t start ${nameOf(slot.agent)}. Check the installation and project folder.`,
      );
    }
  }

  function target(room: Room, run: string, agent?: Agent) {
    const session = terminals.get(run);
    if (!session || !room.slots.some((slot) => slot.run === run && (!agent || agent === slot.agent))) {
      throw new Error("This terminal closed. Open it again from the agent’s profile.");
    }
    return session;
  }

  function deliver(room: Room, message: Extract<Command, { type: "send" }>, bytes?: Uint8Array) {
    const { recipients, text, turn: id, replyTo, files } = message;
    if (new Set(recipients.map((r) => r.agent)).size !== recipients.length)
      throw new Error("Choose each agent only once.");
    if (room.turns.some((turn) => turn.id === id)) throw new Error("This message was already sent.");
    const parent = replyTo
      ? room.turns.flatMap(posts).find((post) => post.ref === replyTo && post.status === "complete" && post.text)
      : undefined;
    if (replyTo && !parent) throw new Error("That reply is no longer available. Choose another message.");

    // To addresses members within a shared chat. All members see the conversation.
    const empty = !room.slots.some((s) => s.member);
    const addressed = recipients.map(({ agent, run }) => {
      const slot = room.slots.find((s) => s.agent === agent);
      if (!slot || (!empty && !slot.member) || slot.run !== run)
        throw new Error("The agents in this chat changed. Check who should answer and send again.");
      return slot;
    });
    const slots = empty ? addressed : room.slots.filter((s) => s.member);
    const commands = slots.map((slot) => (slot.run ? undefined : getCommand(slot.agent)));
    const targets = slots.map((slot, index) => {
      if (!slot.run) launch(room, slot, commands[index]);
      if (!slot.run) {
        throw new Error(slot.error ?? "Couldn’t start this agent.");
      }
      return { session: target(room, slot.run, slot.agent), reply: newReply(slot.agent), slot };
    });

    const greeted = greetedAgent(text);
    const to =
      addressed.length < slots.length
        ? addressed.map((s) => s.agent)
        : slots.length > 1 && greeted && slots.some((s) => s.agent === greeted)
          ? [greeted]
          : undefined;
    const turn: Turn = { id, text, time: nextMessageTime(), to, replyTo, replies: targets.map((t) => t.reply) };
    const previousName = room.name;
    const title = text || files?.[0]?.name || "";
    if (!room.name) room.name = Array.from(title.replace(/\s+/g, " ")).slice(0, roomNameLimit).join("");
    room.turns.push(turn);
    // Commit the whole batch before any terminal can receive a path.
    if (files && bytes) {
      try {
        history.saveWithFiles(room, turn, files, bytes);
      } catch {
        room.turns.pop();
        room.name = previousName;
        throw new Error("Couldn’t save the files. Check your disk space and folder permissions. Nothing was sent.");
      }
    }
    rooms.splice(rooms.indexOf(room), 1);
    rooms.unshift(room);
    for (const { session, reply } of targets) session.enqueue({ turn, reply, parent });

    shareReplies(room, turn, targets);
    return turn;
  }

  function shareReplies(room: Room, turn: Turn, targets: { session: AgentTerminal; reply: Reply; slot: Slot }[]) {
    // Only a human send opens a round. A new send supersedes any unfinished
    // discussion. Wait for active speakers, but don't wait on a permission dialog.
    rounds.delete(room);
    if (room.sharing === "immediate" && targets.length > 1) {
      let expired = false;
      let timer: Timer | undefined;
      const share = () => {
        // Batch answers arriving together. A stalled CLI must not hold up the others.
        const waiting = targets.some(
          ({ reply, slot }) =>
            reply.status === "waiting" && !reply.needsEnter && (!slot.attention || slot.attention === "busy"),
        );
        if (waiting && !expired) {
          if (!timer && turn.replies.some((p) => p.status === "complete" && p.text)) {
            timer = setTimeout(() => {
              if (rounds.get(room) !== share) return;
              expired = true;
              changed(room);
            }, 900);
          }
          return;
        }
        for (const { session, reply, slot } of targets) {
          if (reply.status !== "complete" || slot.run !== session.run || !slot.member) continue;
          if (!turn.replies.some((other) => other !== reply && other.status === "complete" && other.text)) continue;
          if (turn.followUps?.some((p) => p.agent === slot.agent)) continue;
          const followUp = newReply(slot.agent);
          turn.followUps ??= [];
          turn.followUps.push(followUp);
          session.enqueue({ turn, reply: followUp, followUp: true });
        }
        if (!turn.replies.some((r) => r.status === "queued" || r.status === "waiting")) {
          clearTimeout(timer);
          rounds.delete(room);
        }
      };
      rounds.set(room, share);
    }
  }

  return {
    newRoom,
    launch,
    spawn,
    target,
    deliver,
    cancelRound(room: Room) {
      rounds.delete(room);
    },
    async stop() {
      rounds.clear();
      await Promise.all([...terminals.values()].map((terminal) => terminal.stop()));
    },
  };
}
