import { profiles } from "../../agents/catalog";
import type { ServerWebSocket } from "bun";
import {
  attachmentBytes,
  validPreferences,
  nameOf,
  command,
  type Agent,
  type Command,
  type Event,
  type Room,
  type Project,
  type Slot,
} from "../../core/protocol";
import { createCouncil, errorMessage } from "../../core/council";
import { History } from "../../core/history";
import { chooseFolder, listFolders, localFolder, workingDirectory, type FolderPicker } from "../../core/folders";
import { agentCommand, type AgentTerminal } from "../../core/terminal";
import page from "./ui/index.html";

type Client = ServerWebSocket<{ room: Room; run?: string }>;
const commandBytes = 512 * 1024;

export function serveCouncil(
  port: number,
  cwd = process.cwd(),
  getCommand: (agent: Agent) => string[] = agentCommand,
  history = new History(cwd),
  pick?: FolderPicker,
) {
  const rooms = history.loadAll();
  // Missing commands remain discoverable, but don't block a first send to the installed group.
  function availableAgents() {
    return [...profiles.values()].map((item) => {
      try {
        getCommand(item.id);
        return item;
      } catch {
        return { ...item, unavailable: true };
      }
    });
  }

  const writes = new Map<Room, Timer>();
  const clients = new Set<Client>();
  const council = createCouncil(history, rooms, changed, getCommand, (run, event) => {
    for (const client of clients) if (client.data.run === run) publish(client, event);
  });
  const { newRoom, target, spawn } = council;

  function publish(client: Client, event: Event) {
    if (client.send(JSON.stringify(event)) === 0) client.close(1013, "Reconnect to refresh");
  }

  function sync(client: Client, initial = false) {
    const room = client.data.room;
    publish(client, {
      type: "workspace",
      catalog: initial ? availableAgents() : undefined,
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
    if (room.turns.length && !writes.has(room))
      writes.set(
        room,
        setTimeout(() => save(room), 120),
      );
    refresh();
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
      council.cancelRound(room);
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
        if (room.sharing === "next") council.cancelRound(room);
        save(room);
        return refresh();
      case "close":
        history.remove(room);
        council.cancelRound(room);
        clearTimeout(writes.get(room));
        writes.delete(room);
        if (rooms.includes(room)) rooms.splice(rooms.indexOf(room), 1);
        for (const other of clients) if (other.data.room === room) other.data = { room: newRoom(room.project) };
        for (const slot of room.slots) if (slot.run) void target(room, slot.run).stop();
        return refresh();
      case "configure": {
        const slot = room.slots.find((s) => s.agent === message.agent);
        if (!slot || slot.run !== message.run) throw new Error("Reopen the agent’s profile to change its settings.");
        const { preferences } = message;
        // Check before saving, even if the participant has not been summoned.
        if (!validPreferences(slot.agent, preferences))
          throw new Error(`Choose a supported model and reasoning level for ${nameOf(slot.agent)}.`);
        const session = slot.run ? target(room, slot.run, slot.agent) : undefined;
        if (session && !session.idle) throw new Error("Wait until the agent is ready to change its settings.");
        try {
          history.remember(history.current, { ...history.defaults, [slot.agent]: preferences });
        } catch {
          throw new Error("Couldn’t save model settings. Check your disk space and folder permissions.");
        }
        slot.preferences = preferences;
        session?.applyPreferences();
        save(room);
        return refresh();
      }
      case "start": {
        const slot = room.slots.find((slot) => slot.agent === message.agent);
        if (slot) council.launch(room, slot);
        if (room.turns.length) save(room);
        return refresh();
      }
      case "send":
        try {
          council.deliver(room, message, bytes);
        } catch (error) {
          refresh();
          throw error;
        }
        if (message.files) return changed(room);
        save(room);
        return refresh();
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
        sync(client, true);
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
      picker?.abort();
      const closing = server.stop(true);
      await council.stop();
      for (const room of writes.keys()) save(room);
      await closing;
    },
  };
}
