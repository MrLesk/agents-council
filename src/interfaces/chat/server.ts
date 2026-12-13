import type { ServerWebSocket } from "bun";
import {
  agents,
  attachmentBytes,
  sessionArgs,
  command,
  posts,
  newReference,
  nextMessageTime,
  type Turn,
  type Reply,
  names,
  roomNameLimit,
  type Agent,
  type Command,
  type Event,
  type Room,
  type Project,
  type Slot,
} from "../../core/protocol";
import { greetedAgent } from "../../core/markers";
import { History } from "../../core/history";
import { chooseFolder, listFolders, localFolder, workingDirectory, type FolderPicker } from "../../core/folders";
import { agentCommand, AgentTerminal } from "../../core/terminal";
import page from "./ui/index.html";

type Client = ServerWebSocket<{ room: Room; run?: string }>;
const commandBytes = 512 * 1024;

// Keep operating system errors and malformed input out of chat alerts.
function errorMessage(error: unknown, fallback: string) {
  return error instanceof Error && !(error instanceof SyntaxError) && !("code" in error) ? error.message : fallback;
}

function newReply(agent: Agent): Reply {
  return { ref: newReference(), agent, acknowledged: false, status: "queued" };
}

export function serveCouncil(
  port: number,
  cwd = process.cwd(),
  getCommand: (agent: Agent) => string[] = agentCommand,
  history = new History(cwd),
  pick?: FolderPicker,
) {
  const rooms = history.loadAll();
  const newRoom = (project: Project, name = ""): Room => ({
    project,
    id: crypto.randomUUID(),
    sharing: "immediate",
    name,
    slots: agents.map((agent) => ({ agent, ready: false, preferences: history.defaults?.[agent] })),
    turns: [],
  });
  const rounds = new Map<Room, () => void>();
  const writes = new Map<Room, Timer>();
  const clients = new Set<Client>();
  const terminals = new Map<string, AgentTerminal>();

  function publish(client: Client, event: Event) {
    if (client.send(JSON.stringify(event)) === 0) client.close(1013, "Reconnect to refresh");
  }

  function sync(client: Client) {
    const room = client.data.room;
    publish(client, {
      type: "workspace",
      cwd: history.cwd(room),
      projects: history.projects,
      room,
      rooms: rooms
        .filter((r) => r.project === room.project && (r.turns.length || r.slots.some((s) => s.member)))
        .map(({ id, name, slots }) => ({
          id,
          name,
          members: slots.filter((slot) => slot.member).map((s) => s.agent),
        })),
    });
  }

  function refresh() {
    for (const client of clients) sync(client);
  }

  function save(room: Room) {
    clearTimeout(writes.get(room));
    writes.delete(room);
    try {
      history.save(room);
    } catch {
      for (const client of clients)
        if (client.data.room === room)
          publish(client, {
            type: "error",
            message: "Couldn’t save this chat. Check your disk space and folder permissions.",
          });
    }
  }

  function changed(room: Room) {
    if (!rooms.includes(room)) return;
    rounds.get(room)?.();
    if (room.turns.length && !writes.has(room))
      writes.set(
        room,
        setTimeout(() => save(room), 120),
      );
    refresh();
  }

  function spawn(room: Room, slot: Slot, project: Project, resolved?: string[]) {
    if (slot.run) throw new Error("This agent is already running.");
    const session = new AgentTerminal(
      slot,
      [...(resolved ?? getCommand(slot.agent)), ...sessionArgs(slot.agent, slot.preferences)],
      workingDirectory(history.cwd({ project, id: room.id }), project === null),
      () => {
        if (room.slots.includes(slot)) changed(room);
      },
      (event) => {
        for (const client of clients) {
          if (client.data.run === session.run) publish(client, event);
        }
      },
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
        `Couldn’t start ${names[slot.agent]}. Check the installation and project folder.`,
      );
    }
  }

  function move(room: Room, message: Extract<Command, { type: "move" }>, project: Project) {
    const active = room.slots.flatMap((s) => (s.run ? [target(room, s.run, s.agent)] : []));
    if (
      room.project !== message.from ||
      active.length !== message.runs.length ||
      active.some((s, i) => s.run !== message.runs[i])
    ) {
      throw new Error("This chat changed. Check the project and agents before moving it.");
    }
    if (active.some((s) => !s.idle))
      throw new Error("Wait for all agents to finish and clear any drafts in their terminals.");
    const replacements: AgentTerminal[] = [];
    try {
      // Prepare every replacement before detaching any of the live sessions.
      const slots = room.slots.map(({ agent, run, preferences, member }) => {
        const next: Slot = { agent, preferences, member, ready: false };
        if (run) replacements.push(spawn(room, next, project));
        return next;
      });
      history.move(room, project);
      rounds.delete(room);
      clearTimeout(writes.get(room));
      writes.delete(room);
      room.project = project;
      room.slots = slots;
    } catch (error) {
      for (const session of replacements) void session.stop();
      throw error;
    }
    for (const client of clients) if (client.data.room === room) client.data.run = undefined;
    for (const session of active) void session.stop();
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
        refresh();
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
        refresh();
        throw new Error("Couldn’t save the files. Check your disk space and folder permissions. Nothing was sent.");
      }
    }
    rooms.splice(rooms.indexOf(room), 1);
    rooms.unshift(room);
    for (const { session, reply } of targets) session.enqueue({ turn, reply, parent });

    shareReplies(room, turn, targets);
    if (files) return changed(room);
    save(room);
    refresh();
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

  function handle(client: Client, message: Command, bytes?: Uint8Array) {
    if (message.type === "create") {
      const project = client.data.room.project;
      if (project !== history.current) history.remember(project);
      client.data = { room: newRoom(project, message.name) };
      return sync(client);
    }
    // A view can unmount just after its room was closed or the client switched rooms.
    if (message.type === "unwatch") {
      if (client.data.room.id === message.room && client.data.run === message.run) client.data.run = undefined;
      return;
    }
    if (message.type === "select") {
      const room = rooms.find((r) => r.id === message.room && r.project === client.data.room.project);
      if (!room) throw new Error("This chat is no longer available.");
      client.data = { room };
      return sync(client);
    }
    const { room } = client.data;
    if (room.id !== message.room) throw new Error("You switched chats. Check the chat and try again.");
    if (
      (message.type === "send" || message.type === "start") &&
      message.project !== undefined &&
      message.project !== room.project
    )
      throw new Error("This chat moved. Check the project and try again.");
    switch (message.type) {
      case "project":
      case "move": {
        const path = message.project;
        // A saved project can still be opened for reading while its disk is disconnected.
        const project = path === null || history.projects.includes(path) ? path : localFolder(path);
        if (project === room.project) return sync(client);
        if (message.type === "move" && project) workingDirectory(project, false);
        const existing = project && !history.projects.includes(project) ? history.load(project) : [];
        if (message.type === "move") move(room, message, project);
        else {
          history.remember(project);
          // A blank, unlisted room can hold a local draft and model choices.
          if (rooms.includes(room)) client.data = { room: newRoom(project) };
          else {
            room.project = project;
            for (const slot of room.slots) slot.error = undefined;
          }
        }
        rooms.push(...existing);
        return refresh();
      }
      case "sharing":
        room.sharing = message.sharing;
        if (room.sharing === "next") rounds.delete(room);
        save(room);
        return refresh();
      case "close":
        history.remove(room);
        rounds.delete(room);
        clearTimeout(writes.get(room));
        writes.delete(room);
        if (rooms.includes(room)) rooms.splice(rooms.indexOf(room), 1);
        for (const other of clients) if (other.data.room === room) other.data = { room: newRoom(room.project) };
        for (const slot of room.slots) if (slot.run) terminals.get(slot.run)?.stop();
        return refresh();
      case "configure": {
        const index = room.slots.findIndex((s) => s.agent === message.agent);
        const slot = room.slots[index];
        if (!slot || slot.run !== message.run) throw new Error("Reopen the agent’s profile to change its settings.");
        const { preferences } = message;
        // Check before saving, even if the participant has not been summoned.
        sessionArgs(slot.agent, preferences);
        const previous = slot.run ? target(room, slot.run, slot.agent) : undefined;
        if (previous && !previous.idle) throw new Error("Wait until the agent is ready to change its settings.");
        // Keep the old run until both the replacement and its saved settings are ready.
        const replacement: Slot = { agent: slot.agent, preferences, ready: false };
        const next = previous && spawn(room, replacement, room.project);
        try {
          history.remember(history.current, { ...history.defaults, [slot.agent]: preferences });
        } catch {
          void next?.stop();
          throw new Error("Couldn’t save model settings. Check your disk space and folder permissions.");
        }
        if (previous) {
          room.slots[index] = replacement;
          slot.member = false;
          void previous.stop();
        } else slot.preferences = preferences;
        save(room);
        return refresh();
      }
      case "start": {
        const slot = room.slots.find((slot) => slot.agent === message.agent);
        if (slot) launch(room, slot);
        if (room.turns.length) save(room);
        return refresh();
      }
      case "send":
        return deliver(room, message, bytes);
    }
    const session = target(room, message.run);
    if (message.type === "watch") {
      client.data.run = session.run;
      return publish(client, session.snapshot());
    }
    if (message.type === "stop") {
      const slot = room.slots.find((s) => s.run === message.run);
      if (slot) slot.member = false;
      void session.stop();
      save(room);
      return refresh();
    }
    if (message.type === "release") return session.release(message.turn, message.followUp);
    if (message.type === "trust") return session.decideFolder(message.path, message.accept);
    if (client.data.run !== message.run) throw new Error("Open the agent’s terminal first.");
    switch (message.type) {
      case "resize":
        return session.resize(message.cols, message.rows);
      case "input":
        return session.input(message.data);
      case "confirmPrompt":
        return session.confirmPrompt();
    }
  }

  let picker: AbortController | undefined;
  async function requestFolder(request: Request) {
    const project = await request.json().catch(() => undefined);
    if (project !== null && (typeof project !== "string" || !history.projects.includes(project)))
      return new Response("Unknown project", { status: 400 });
    if (picker || request.signal.aborted) return Response.json({ path: null });
    picker = new AbortController();
    try {
      return await chooseFolder(project, AbortSignal.any([picker.signal, request.signal]), pick);
    } finally {
      picker = undefined;
    }
  }

  const server = Bun.serve<Client["data"]>({
    hostname: "127.0.0.1",
    port,
    development: false,
    maxRequestBodySize: 32 * 1024,
    routes: { "/": page },
    fetch(request, server) {
      const host = `127.0.0.1:${server.port}`;
      const url = new URL(request.url);
      if (!["/ws", "/folders", "/folders/choose"].includes(url.pathname))
        return new Response("Not found", { status: 404 });
      if (request.headers.get("host") !== host || request.headers.get("origin") !== `http://${host}`) {
        return new Response("Forbidden", { status: 403 });
      }
      if (url.pathname !== "/ws") {
        if (request.method !== "POST") return new Response("Use POST", { status: 405 });
        if (url.pathname === "/folders") return listFolders(request);
        server.timeout(request, 0);
        return requestFolder(request);
      }
      const room = rooms.find((r) => r.id === url.searchParams.get("room")) ?? newRoom(history.current);
      if (server.upgrade(request, { data: { room } })) return;
      return new Response("Upgrade required", { status: 426 });
    },
    websocket: {
      idleTimeout: 0,
      maxPayloadLength: commandBytes + 1 + attachmentBytes,
      backpressureLimit: 16 * 1024 * 1024,
      closeOnBackpressureLimit: true,
      open(client) {
        clients.add(client);
        sync(client);
      },
      close(client) {
        clients.delete(client);
      },
      message(client, data) {
        try {
          // A binary message is one JSON command line followed by the files in order.
          const end = typeof data === "string" ? Buffer.byteLength(data) : data.indexOf(10);
          if (end < 0 || end > commandBytes) throw new Error("Council couldn’t complete that request. Try again.");
          const header = typeof data === "string" ? data : data.subarray(0, end).toString("utf8");
          const bytes = typeof data === "string" ? undefined : data.subarray(end + 1);
          const parsed = command.safeParse(JSON.parse(header));
          if (!parsed.success) throw new Error("Council couldn’t complete that request. Try again.");
          const files = parsed.data.type === "send" ? parsed.data.files : undefined;
          if (bytes?.length !== files?.reduce((total, file) => total + file.size, 0))
            throw new Error("Couldn’t attach the files. Remove them and add them again.");
          handle(client, parsed.data, bytes);
        } catch (error) {
          publish(client, {
            type: "error",
            message: errorMessage(error, "Council couldn’t complete that request. Try again."),
          });
        }
      },
    },
  });

  return {
    url: server.url,
    async stop() {
      rounds.clear();
      picker?.abort();
      const closing = server.stop(true);
      await Promise.all([...terminals.values()].map((terminal) => terminal.stop()));
      for (const room of writes.keys()) save(room);
      await closing;
    },
  };
}
