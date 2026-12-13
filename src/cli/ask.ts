import { createCouncil } from "../core/council";
import { History } from "../core/history";
import { agents, messageLimit, names, posts, type Agent, type Reply, type Room, type Slot } from "../core/protocol";

export function recipients(value: string | undefined) {
  if (!value) throw new Error("Choose who to ask with --to claude,antigravity.");
  const selected: Agent[] = [];
  for (const part of value.split(",")) {
    const name = part.trim().toLowerCase();
    const agent = agents.find((key) => key === name || names[key].toLowerCase() === name);
    if (!agent) throw new Error("Choose from claude, codex and antigravity (agy).");
    if (selected.includes(agent)) throw new Error(`Choose ${names[agent]} only once.`);
    selected.push(agent);
  }
  return selected;
}

function problem(reply: Reply, slot: Slot) {
  if (reply.status === "complete") return;
  if (reply.status === "cancelled" || reply.status === "interrupted" || !slot.run)
    return "The agent stopped before finishing its reply.";
  if (reply.needsEnter) return "Council could not confirm delivery. Check the agent in its own terminal.";
  switch (slot.attention) {
    case "login":
      return `Sign in with ${slot.agent} and try again.`;
    case "folder":
      return `Run ${slot.agent} in this folder to review access, then try again.`;
    case "hooks":
    case "choice":
    case "setup":
    case "approval":
      return `Open ${slot.agent} in this folder to review its prompt.`;
  }
}

function answer(reply: Reply, slot: Slot, stopped?: string) {
  const { agent, acknowledged, ref, replyTo } = reply;
  const error = problem(reply, slot) ?? (reply.status === "complete" ? undefined : stopped);
  return { agent, acknowledged, ref, replyTo, text: reply.status === "complete" ? reply.text || "" : undefined, error };
}

export type Result = { ok: boolean; replies: ReturnType<typeof answer>[]; error?: string };

// A consultation owns its agents. A follow-up must never silently open replacement
// terminals that have lost the context of the original question.
export function consultation(group: Agent[], independent: boolean, timeout: number, signal: AbortSignal) {
  const cwd = process.cwd();
  const history = new History(cwd, undefined, { prepare: false });
  let check: (() => void) | undefined;
  const council = createCouncil(history, [], () => check?.());
  const room = council.newRoom(cwd);
  if (independent) room.sharing = "next";

  function ask(text: string, to = group): Promise<Result> {
    if (check) throw new Error("Wait for the current question to finish.");
    if (!text.trim() || text.length > messageLimit)
      throw new Error(`Use a question of 1 to ${messageLimit} characters.`);
    if (to.some((agent) => !group.includes(agent))) throw new Error("Choose an agent in this conversation.");
    if (room.slots.some((slot) => slot.member && !slot.run))
      throw new Error("An agent stopped. Start a new conversation.");
    // A directed first question still goes to all members for context.
    if (!room.turns.length) for (const agent of group) slotFor(room, agent).member = true;
    const turn = council.deliver(room, {
      type: "send",
      room: room.id,
      turn: crypto.randomUUID(),
      text,
      recipients: to.map((agent) => ({ agent, run: slotFor(room, agent).run })),
    });
    return new Promise((resolve) => {
      const expired = setTimeout(() => finish(`No complete reply within ${timeout} seconds.`), timeout * 1000);
      const abort = () => finish("Interrupted.");
      function finish(stopped?: string) {
        const replies = posts(turn)
          .toSorted((a, b) => (a.finishedAt ?? Infinity) - (b.finishedAt ?? Infinity))
          .map((reply) => answer(reply, slotFor(room, reply.agent), stopped));
        if (replies.some((p) => p.text === undefined && !p.error)) return;
        clearTimeout(expired);
        signal.removeEventListener("abort", abort);
        check = undefined;
        resolve({ ok: replies.every((p) => !p.error), replies });
      }
      check = finish;
      signal.addEventListener("abort", abort);
      if (signal.aborted) abort();
      else finish();
    });
  }
  return {
    ask,
    async close(save: boolean) {
      await council.stop();
      if (!save || !room.turns.length) return;
      history.save(room);
      return room.transcriptPath;
    },
  };
}

function slotFor(room: Room, agent: Agent) {
  const slot = room.slots.find((s) => s.agent === agent);
  if (!slot) throw new Error("Unknown agent.");
  return slot;
}
