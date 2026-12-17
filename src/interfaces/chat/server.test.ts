import { agentIds } from "../../agents/registry";
import { afterEach, expect, test } from "bun:test";
import { isAbsolute, join } from "node:path";
import { attachmentBytes, timeline, type Agent, type Command, type Event, type Workspace } from "../../core/protocol";
import { serveCouncil as serve } from "./server";
import { History } from "../../core/history";
import {
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  statSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { homedir, tmpdir } from "node:os";

// Tests for the original CLIs' native menus and specific timing scenarios.
const originalAgents = ["claude", "codex", "agy"];
const agents = agentIds();
const stores: string[] = [];
function temporaryDirectory() {
  const root = realpathSync(mkdtempSync(join(tmpdir(), "council-test-")));
  stores.push(root);
  return root;
}
function storage() {
  return new History(process.cwd(), temporaryDirectory());
}
function serveCouncil(port: number, cwd: string, command: Parameters<typeof serve>[2], history = storage()) {
  return serve(port, cwd, command, history);
}

const fixture = join(import.meta.dir, "../../test/agent.ts");
const servers: ReturnType<typeof serveCouncil>[] = [];
const connections: WebSocket[] = [];
afterEach(async () => {
  for (const socket of connections.splice(0)) socket.close();
  await Promise.all(servers.splice(0).map((server) => server.stop()));
  for (const root of stores.splice(0)) rmSync(root, { recursive: true, force: true });
});

function launch() {
  const server = serveCouncil(0, process.cwd(), (agent) => [process.execPath, fixture, agent]);
  servers.push(server);
  return server;
}

async function connect(url: URL, selected = "") {
  // The DOM constructor type hides Bun's header option.
  const Socket = WebSocket as unknown as new (url: string, options: Bun.WebSocketOptions) => WebSocket;
  const socket = new Socket(`ws://${url.host}/ws?room=${selected}`, { headers: { Origin: url.origin } });
  connections.push(socket);
  const events: Event[] = [];
  let state: Workspace | undefined;
  let output = "";
  socket.onmessage = (event) => {
    const message: Event = JSON.parse(String(event.data));
    if (message.type === "workspace") state = message;
    if (message.type === "screen") output = message.data;
    if (message.type === "output") output += message.data;
    events.push(message);
  };

  function send(message: Command, bytes?: Uint8Array) {
    const data = JSON.stringify(message);
    socket.send(bytes ? Buffer.concat([Buffer.from(`${data}\n`), bytes]) : data);
  }

  async function wait(condition: () => boolean) {
    const limit = Date.now() + 3000;
    while (!condition()) {
      if (Date.now() > limit) throw new Error(`Missing event. Last state ${JSON.stringify(events.slice(-3))}`);
      await Bun.sleep(10);
    }
  }

  await wait(() => !!state);
  const room = () => {
    if (!state) throw new Error("No workspace");
    return state.room;
  };
  const slot = (agent: Agent) => room().slots.find((s) => s.agent === agent);
  const watch = async (run: string) => {
    const start = events.length;
    send({ type: "watch", room: room().id, run });
    await wait(() => events.slice(start).some((e) => e.type === "screen" && e.run === run));
  };
  async function start(agent: Agent) {
    const id = room().id;
    send({ type: "start", room: id, agent });
    await wait(() => !!slot(agent)?.run);
    const run = slot(agent)?.run;
    if (!run) throw new Error(`Failed to start ${agent}`);
    await wait(() => !!slot(agent)?.ready);
    await watch(run);
    await wait(() => output.includes(`${agent} ready`));
    expect(output).toContain(`${agent} ready`);
    return { agent, run };
  }
  async function rejects(message: Command, bytes?: Uint8Array) {
    const index = events.length;
    send(message, bytes);
    await wait(() => events.slice(index).some((e) => e.type === "error"));
  }
  return {
    room,
    workspace: () => state,
    recent: () => state?.rooms ?? [],
    sawReview: () => events.some((e) => e.type === "workspace" && e.room.slots.some((s) => s.attention === "hooks")),
    send,
    start,
    wait,
    watch,
    slot,
    rejects,
    output: () => output,
    close: () => socket.close(),
  };
}

test("all terminals can read distinct local copies, even with no folder, no caption or duplicate names", async () => {
  const root = temporaryDirectory();
  const store = new History(process.cwd(), root);
  const app = serveCouncil(0, process.cwd(), (agent) => [process.execPath, fixture, agent, "files"], store);
  servers.push(app);
  const c = await connect(app.url);
  const room = c.room().id;
  c.send({ type: "project", room, project: null });
  c.send({ type: "sharing", room, sharing: "next" });
  const first = Buffer.from("Confidential file body\n");
  const second = Buffer.from([0, 10, 27, 255]);
  const bytes = Buffer.concat([first, second]);
  const name = "Review 東京 [msg=bad].txt";
  const message = {
    type: "send" as const,
    turn: crypto.randomUUID(),
    room,
    project: null,
    text: "",
    recipients: agents.map((agent) => ({ agent })),
    files: [
      { name, size: first.length },
      { name, size: second.length },
      { name: "empty", size: 0 },
    ],
  };
  c.send(message, bytes);
  const turn = () => c.room().turns[0];
  await c.wait(() => turn()?.replies.filter((r) => r.status === "complete").length === agents.length);
  expect(c.room().name).toBe(name);
  const files = turn()?.files;
  if (!files) throw new Error("Missing file metadata");
  expect(files.map(({ name, size }) => ({ name, size }))).toEqual(message.files);
  expect(new Set(files.map((f) => f.path)).size).toBe(3);
  expect(files.map((file) => readFileSync(file.path))).toEqual([first, second, Buffer.alloc(0)]);
  for (const file of files) {
    expect(file.path).toStartWith(join(root, `files-${room}`));
    expect(statSync(file.path).mode & 0o077).toBe(0);
  }
  for (const post of turn()?.replies ?? []) {
    expect(post.text).toBe(`Read file sizes in bytes: ${first.length}, 4, 0`);
    const run = c.slot(post.agent)?.run;
    if (!run) throw Error("Missing test terminal");
    await c.watch(run);
    expect(c.output()).not.toContain("Confidential file body");
    expect(c.output()).not.toContain("[msg=bad]");
  }
  const original = turn()?.replies[0]?.ref;
  c.send(
    {
      ...message,
      turn: crypto.randomUUID(),
      replyTo: original,
      text: "Please compare.",
      recipients: [{ agent: "codex", run: c.slot("codex")?.run }],
    },
    bytes,
  );
  await c.wait(() => c.room().turns[1]?.replies.filter((r) => r.status === "complete").length === agents.length);
  expect(c.room().turns[1]?.to).toEqual(["codex"]);
  expect(c.room().turns[1]?.replyTo).toBe(original);
  expect(c.room().turns[1]?.replies.map((r) => r.text)).toEqual(
    agents.map((id) => (id === "codex" ? `Read file sizes in bytes: ${first.length}, 4, 0` : "")),
  );
  await c.watch(c.slot("agy")?.run ?? "");
  expect(c.output()).toContain("You are observing");
  expect(c.output()).toContain("Attachments: ");
  await app.stop();
  servers.splice(servers.indexOf(app), 1);
  const restored = new History(process.cwd(), root);
  const saved = restored.load(null)[0];
  if (!saved) throw Error("Missing saved chat");
  expect(saved.turns[0]?.files).toEqual(files);
  restored.move(saved, process.cwd());
  const moved = restored.load()[0];
  if (!moved) throw Error("Missing moved chat");
  expect(moved.turns[0]?.files).toEqual(files);
  for (const file of files) expect(statSync(file.path).size).toBe(file.size);
  restored.remove(moved);
  expect(readdirSync(root)).not.toContain(`files-${room}`);
}, 10000);

test("invalid or incomplete attachments cannot start terminals, inject paths or send partial messages", async () => {
  const root = temporaryDirectory();
  const store = new History(process.cwd(), root);
  const app = serveCouncil(0, process.cwd(), (agent) => [process.execPath, fixture, agent], store);
  servers.push(app);
  const c = await connect(app.url);
  const room = c.room().id;
  const file = { name: "sample.txt", size: 1 };
  const msg = {
    type: "send" as const,
    room,
    text: "Only send with the file",
    turn: crypto.randomUUID(),
    recipients: [{ agent: "claude" as const }],
    files: [file],
  };
  await c.rejects(msg);
  for (const payload of [Buffer.alloc(0), Buffer.alloc(2)]) await c.rejects(msg, payload);
  const bytes = Buffer.from("a");
  for (const change of [
    { name: "../outside" },
    { name: "a\\outside" },
    { name: "\x1b[201~" },
    { path: "/private" },
    { size: -1 },
    { size: attachmentBytes + 1 },
  ]) {
    await c.rejects({ ...msg, files: [{ ...file, ...change }] }, bytes);
  }
  await c.rejects({ ...msg, files: Array(11).fill(file) }, Buffer.alloc(11));
  await c.rejects({ ...msg, files: undefined, text: " " });
  await c.rejects({ ...msg, files: undefined }, bytes);
  await c.rejects({ ...msg, project: null }, bytes);
  expect(c.room().slots.some((s) => s.run)).toBeFalse();
  expect(readdirSync(root)).not.toContain(`files-${room}`);
  // Simulate a transcript write failure after the new copies have been written.
  const { run, agent } = await c.start("claude");
  const save = store.save;
  store.save = () => {
    throw new Error("Disk full");
  };
  const withRun = { ...msg, recipients: [{ run, agent }] };
  await c.rejects(withRun, bytes);
  expect(c.room().turns).toHaveLength(0);
  expect(c.room().name).toBe("");
  expect(c.output()).not.toContain(msg.text);
  expect(readdirSync(join(root, `files-${room}`))).toHaveLength(0);
  store.save = save;
  c.send(withRun, bytes);
  await c.wait(() => c.room().turns[0]?.replies[0]?.status === "complete");
  await c.rejects(withRun, bytes);
  expect(c.room().turns).toHaveLength(1);
});

test("folder trust stays manual and each CLI receives only the user's decision for its current run", async () => {
  const app = serveCouncil(0, process.cwd(), (agent) => [process.execPath, fixture, agent, "folder"]);
  servers.push(app);
  const c = await connect(app.url);
  const room = c.room().id;
  c.send({ type: "move", room, from: process.cwd(), project: null, runs: [] });
  await c.wait(() => c.room().project === null);
  c.send({ type: "sharing", room, sharing: "next" });
  const post = () =>
    c.send({
      type: "send",
      turn: crypto.randomUUID(),
      room,
      recipients: originalAgents.map((agent) => ({ agent })),
      text: "Wait for my decision",
    });
  post();
  await c.wait(() => originalAgents.every((agent) => !!c.slot(agent)?.trustPath));
  const path = c.workspace()?.cwd;
  if (!path) throw Error("Missing working folder");
  const refuse = { type: "trust" as const, room, path, accept: false };
  const old = c.slot("agy")?.run;
  if (!old) throw Error("Missing run");
  await c.rejects({ ...refuse, run: old, path: process.cwd() });
  await c.rejects({ ...refuse, run: crypto.randomUUID() });
  expect(c.room().turns[0]?.replies.every((r) => r.status === "queued")).toBeTrue();
  for (const agent of originalAgents) {
    const run = c.slot(agent)?.run;
    if (!run) throw Error("Missing run");
    expect(c.slot(agent)?.trustPath).toBe(path);
    await c.watch(run);
    expect(c.output()).not.toContain("Wait for my decision");
    c.send({ ...refuse, run });
    await c.wait(() => !c.slot(agent)?.run);
    expect(c.slot(agent)?.member).toBeFalse();
    expect(c.slot(agent)?.error).toBeUndefined();
    expect(c.room().turns[0]?.replies.find((r) => r.agent === agent)?.status).toBe("cancelled");
  }
  post();
  await c.wait(() => originalAgents.every((agent) => !!c.slot(agent)?.trustPath));
  await c.rejects({ ...refuse, run: old, accept: true });
  for (const agent of originalAgents) {
    const run = c.slot(agent)?.run;
    if (!run) throw Error("Missing run");
    c.send({ ...refuse, run, accept: true });
    await c.wait(() => c.room().turns[1]?.replies.find((r) => r.agent === agent)?.status === "complete");
    await c.rejects({ ...refuse, run });
    await c.watch(run);
    expect(c.output()).toContain("Folder accepted");
    expect(c.output().match(/Wait for my decision/g)).toHaveLength(1);
    expect(c.slot(agent)?.trustPath).toBeUndefined();
  }
}, 10000);

test("a changed screen after the arrow key cannot receive confirmation", async () => {
  const app = serveCouncil(0, process.cwd(), (agent) => [process.execPath, fixture, agent, "changed-folder"]);
  servers.push(app);
  const c = await connect(app.url);
  const room = c.room().id;
  c.send({ type: "start", room, agent: "claude" });
  await c.wait(() => !!c.slot("claude")?.trustPath);
  const run = c.slot("claude")?.run;
  if (!run) throw Error("Missing run");
  c.send({ type: "trust", room, run, path: process.cwd(), accept: true });
  await c.wait(() => c.slot("claude")?.attention === "approval");
  await c.rejects({ type: "trust", room, run, path: process.cwd(), accept: true });
  await c.watch(run);
  expect(c.output()).toContain("Allow this command?");
  expect(c.slot("claude")?.trustPath).toBeUndefined();
});

test("the local folder picker lists only subfolders and rejects foreign pages and invalid paths", async () => {
  const { url } = launch();
  const root = temporaryDirectory();
  const project = join(root, "A new project");
  mkdirSync(project);
  mkdirSync(join(root, ".hidden"));
  writeFileSync(join(root, "private.txt"), "not a directory");
  const browse = (path: string, origin = url.origin) =>
    fetch(new URL("folders", url), {
      method: "POST",
      headers: { origin, "content-type": "application/json" },
      body: JSON.stringify(path),
    });
  expect((await browse(root, "https://other.invalid")).status).toBe(403);
  for (const invalid of ["relative", join(root, "missing"), join(root, "private.txt"), `${root}\0file`]) {
    expect((await browse(invalid)).status).toBe(400);
  }
  const listing = await (await browse(root)).json();
  expect(listing).toEqual({ path: root, parent: join(root, ".."), folders: [project] });
  expect(await (await browse(project)).json()).toEqual({ path: project, parent: root, folders: [] });
});

test("the system folder picker only accepts same-origin requests for known projects and never switches chats itself", async () => {
  const root = temporaryDirectory();
  const initial = join(root, "A project");
  const chosen = join(root, "O'Brien & Co");
  mkdirSync(initial);
  mkdirSync(chosen);
  const store = new History(initial, temporaryDirectory());
  const starts: string[] = [];
  let choice: string | null | undefined = chosen;
  const app = serve(0, initial, undefined, store, async (start) => {
    starts.push(start);
    if (choice === undefined) throw Error("No desktop");
    return choice;
  });
  servers.push(app);
  const c = await connect(app.url);
  const url = new URL("folders/choose", app.url);
  const open = (project: string | null, origin = app.url.origin) =>
    fetch(url, { method: "POST", headers: { origin }, body: JSON.stringify(project) });
  expect((await open(initial, "https://other.invalid")).status).toBe(403);
  expect((await fetch(url, { headers: { origin: app.url.origin } })).status).toBe(405);
  expect((await open(chosen)).status).toBe(400);
  expect(starts).toHaveLength(0);
  expect(await (await open(initial)).json()).toEqual({ path: chosen });
  expect(starts[0]).toBe(root);
  expect(store.projects).toEqual([initial]);
  expect(c.room().project).toBe(initial);
  choice = null;
  expect(await (await open(null)).json()).toEqual({ path: null });
  expect(starts[1]).toBe(homedir());
  choice = join(root, "missing");
  expect(await (await open(initial)).json()).toEqual({ fallback: root });
  choice = undefined;
  expect(await (await open(initial)).json()).toEqual({ fallback: root });
  expect(store.current).toBe(initial);
});

test("only one system picker opens and closing the request releases it", async () => {
  const opened = Promise.withResolvers<void>();
  const closed = Promise.withResolvers<void>();
  let calls = 0;
  const app = serve(0, process.cwd(), undefined, storage(), async (_, signal) => {
    if (++calls > 1) return;
    opened.resolve();
    signal.addEventListener("abort", () => closed.resolve(), { once: true });
    await closed.promise;
    return null;
  });
  servers.push(app);
  const open = (signal?: AbortSignal) =>
    fetch(new URL("folders/choose", app.url), {
      method: "POST",
      headers: { origin: app.url.origin },
      body: "null",
      signal,
    });
  const controller = new AbortController();
  const first = open(controller.signal).catch(() => undefined);
  await opened.promise;
  expect(await (await open()).json()).toEqual({ path: null });
  expect(calls).toBe(1);
  controller.abort();
  await Promise.all([first, closed.promise]);
  expect(await (await open()).json()).toEqual({ fallback: homedir() });
  expect(calls).toBe(2);
});

test("switching projects leaves existing rooms and processes in place and remembers the selection", async () => {
  const root = temporaryDirectory();
  const folder = join(temporaryDirectory(), "Project with spaces");
  mkdirSync(folder);
  const start = () => {
    const app = serveCouncil(
      0,
      process.cwd(),
      (agent) => [process.execPath, fixture, agent],
      new History(process.cwd(), root),
    );
    servers.push(app);
    return app;
  };
  const server = start();
  const a = await connect(server.url);
  const original = a.room().id;
  const first = await a.start("codex");
  const b = await connect(server.url, original);
  a.send({ type: "project", room: original, project: folder });
  await a.wait(() => a.room().project === folder);
  const second = a.room().id;
  expect(second).not.toBe(original);
  expect(a.recent()).toHaveLength(0);
  expect(a.workspace()?.projects).toEqual([process.cwd(), folder]);
  expect(b.room().project).toEqual(process.cwd());
  expect(b.slot("codex")?.run).toBe(first.run);
  await a.rejects({ type: "select", room: original });
  await a.rejects({ type: "watch", room: second, run: first.run });
  a.send({
    type: "send",
    room: second,
    turn: crypto.randomUUID(),
    recipients: [{ agent: "claude" }],
    text: "New topic",
  });
  await a.wait(() => a.room().turns[0]?.replies[0]?.status === "complete");
  const run = a.slot("claude")?.run;
  if (!run) throw Error("Missing session");
  await a.watch(run);
  expect(a.output()).toContain(folder);
  expect(b.recent().map((r) => r.id)).toEqual([original]);
  await b.watch(first.run);
  expect(b.output()).not.toContain("New topic");
  a.send({ type: "create" });
  await a.wait(() => a.room().id !== second);
  expect(a.room().project).toBe(folder);
  expect(a.recent().map((r) => r.id)).toEqual([second]);
  await server.stop();
  servers.splice(servers.indexOf(server), 1);
  const reopened = await connect(start().url);
  expect(reopened.room().project).toBe(folder);
  expect(reopened.recent().map((r) => r.id)).toEqual([second]);
  expect(statSync(join(root, "projects.json")).mode & 0o077).toBe(0);
});

test("moving an idle group changes all working directories, preserving the chat, settings and link", async () => {
  const root = temporaryDirectory();
  const folder = temporaryDirectory();
  const store = new History(process.cwd(), root);
  const command = (agent: Agent) => [process.execPath, fixture, agent, "normal"];
  const app = serveCouncil(0, process.cwd(), command, store);
  servers.push(app);
  const c = await connect(app.url);
  const room = c.room().id;
  const preferences = { model: "gpt-6.3-astra", effort: "medium" };
  c.send({ type: "configure", room, agent: "codex", preferences });
  c.send({ type: "sharing", room, sharing: "next" });
  const recipients = [];
  for (const agent of agents) recipients.push(await c.start(agent));
  expect(c.room().transcriptPath).toBeUndefined();
  c.send({ type: "send", room, turn: crypto.randomUUID(), text: "Save this chat", recipients });
  await c.wait(() => !!c.room().turns[0] && c.room().slots.every((s) => s.ready));
  const viewer = await connect(app.url, room);
  const original = c.room().transcriptPath;
  if (!original) throw Error("Missing chat path");
  expect(isAbsolute(original)).toBeTrue();
  expect(JSON.parse(readFileSync(original, "utf8")).id).toBe(room);
  const before = c.room().turns;
  const runs = recipients.map((r) => r.run);
  c.send({ type: "move", room, from: process.cwd(), project: folder, runs });
  await c.wait(() => c.room().project === folder && c.room().slots.every((s) => s.ready));
  await viewer.wait(() => viewer.room().project === folder);
  const moved = c.room().transcriptPath;
  if (!moved) throw Error("Missing moved chat path");
  expect(moved).not.toBe(original);
  expect(viewer.room().transcriptPath).toBe(moved);
  const saved = JSON.parse(readFileSync(moved, "utf8"));
  expect(saved.turns[0].text).toBe("Save this chat");
  expect(saved.transcriptPath).toBeUndefined();
  expect(c.room().id).toBe(room);
  expect(c.room().turns).toEqual(before);
  expect(c.room().sharing).toBe("next");
  for (const agent of agents) {
    const run = c.slot(agent)?.run;
    if (!run) throw Error("Missing session");
    expect(runs).not.toContain(run);
    await c.watch(run);
    expect(c.output()).toContain(folder);
    expect(c.output()).not.toContain("Save this chat");
    if (agent === "codex") expect(c.output()).toContain("Applied GPT-6.3-Astra medium");
  }
  const old = recipients[0];
  if (!old) throw Error("No run");
  await viewer.rejects({ type: "input", room, run: old.run, data: "stale" });
  expect(store.load()).toHaveLength(0);
  expect(store.load(folder).map((r) => r.id)).toEqual([room]);
  c.send({ type: "project", room, project: process.cwd() });
  await c.wait(() => c.room().id !== room);
  expect(c.recent()).toHaveLength(0);
  await app.stop();
  servers.splice(servers.indexOf(app), 1);
  const restarted = serveCouncil(0, process.cwd(), command, new History(process.cwd(), root));
  servers.push(restarted);
  const direct = await connect(restarted.url, room);
  expect(direct.room().transcriptPath).toBe(moved);
  expect(direct.room().project).toBe(folder);
  expect(direct.room().turns).toEqual(
    before.map((turn) => ({ ...turn, replies: turn.replies.map(({ needsEnter, ...saved }) => saved) })),
  );
  expect(direct.slot("codex")?.preferences).toEqual(preferences);
  expect(direct.room().slots.every((s) => s.member && !s.run)).toBeTrue();
  await direct.start("agy");
  expect(direct.output()).toContain(folder);
}, 10000);

test("No folder uses a private directory per chat across agents, model switches and server restarts", async () => {
  const root = temporaryDirectory();
  const start = () => {
    const app = serveCouncil(
      0,
      process.cwd(),
      (agent) => [process.execPath, fixture, agent, "normal"],
      new History(process.cwd(), root),
    );
    servers.push(app);
    return app;
  };
  const app = start();
  const c = await connect(app.url);
  const room = c.room().id;
  c.send({ type: "move", room, from: process.cwd(), project: null, runs: [] });
  await c.wait(() => c.room().project === null);
  await c.rejects({ type: "start", room, agent: "codex", project: process.cwd() });
  await c.rejects({
    type: "send",
    room,
    turn: crypto.randomUUID(),
    recipients: [{ agent: "codex" }],
    project: process.cwd(),
    text: "Stale tab",
  });
  expect(c.room().slots.some((s) => s.run)).toBeFalse();
  const folder = c.workspace()?.cwd;
  if (!folder) throw Error("Missing working folder");
  expect(folder).not.toBe(process.cwd());
  for (const agent of agents) {
    await c.start(agent);
    expect(c.output()).toContain(folder);
  }
  expect(readdirSync(folder)).toHaveLength(0);
  expect(statSync(folder).mode & 0o077).toBe(0);
  writeFileSync(join(folder, "keep.md"), "user file");
  const old = c.slot("codex")?.run;
  c.send({ type: "configure", room, agent: "codex", run: old, preferences: { model: "gpt-6.2-sol", effort: "high" } });
  await c.wait(() => !!c.slot("codex")?.ready && c.slot("codex")?.preferences?.model === "gpt-6.2-sol");
  const run = c.slot("codex")?.run;
  if (!run) throw Error("Missing session");
  expect(old).toBe(run);
  await c.watch(run);
  expect(c.output()).toContain(folder);
  c.send({ type: "sharing", room, sharing: "next" });
  c.send({ type: "send", room, turn: crypto.randomUUID(), recipients: [{ agent: "codex", run }], text: "An idea" });
  await c.wait(() => !!c.room().turns[0]?.replies.every((r) => r.status === "complete"));
  expect(c.room().transcriptPath).toBe(join(root, "no-folder", `${room}.json`));
  const other = await connect(app.url);
  expect(other.room().project).toBeNull();
  expect(other.workspace()?.cwd).not.toBe(folder);
  await other.start("claude");
  expect(other.output()).not.toContain(folder);
  await app.stop();
  servers.splice(servers.indexOf(app), 1);
  const restored = await connect(start().url);
  expect(restored.room().project).toBeNull();
  expect(restored.recent().map((r) => r.id)).toEqual([room]);
  restored.send({ type: "select", room });
  await restored.wait(() => restored.room().id === room);
  expect(restored.workspace()?.cwd).toBe(folder);
  expect(restored.room().transcriptPath).toBe(c.room().transcriptPath);
  await restored.start("codex");
  expect(restored.output()).toContain(folder);
  expect(readFileSync(join(folder, "keep.md"), "utf8")).toBe("user file");
}, 10000);

test("invalid folders, stale runs, drafts, queued work and a failed replacement keep the original group", async () => {
  let fail = false;
  const app = serveCouncil(0, process.cwd(), (agent) => {
    if (fail && agent === "codex") throw Error("CLI unavailable");
    return [process.execPath, fixture, agent];
  });
  servers.push(app);
  const c = await connect(app.url);
  const room = c.room().id;
  const project = temporaryDirectory();
  const a = await c.start("claude");
  const b = await c.start("codex");
  const move = { type: "move" as const, room, project, from: process.cwd(), runs: [a.run, b.run] };
  for (const path of ["relative", fixture, join(project, "missing")]) {
    await c.rejects({ ...move, project: path });
    await c.rejects({ type: "project", room, project: path });
  }
  await c.rejects({ ...move, from: null });
  await c.rejects({ ...move, runs: [b.run] });
  await c.rejects({ ...move, runs: [a.run, crypto.randomUUID()] });
  fail = true;
  await c.rejects(move);
  fail = false;
  c.send({ type: "input", room, run: b.run, data: "unfinished" });
  await c.wait(() => c.output().includes("unfinished") && !c.slot("codex")?.ready);
  await c.rejects(move);
  c.send({ type: "send", room, turn: crypto.randomUUID(), text: "A question", recipients: [a, b] });
  await c.wait(() => c.room().turns[0]?.replies[1]?.status === "queued");
  await c.rejects(move);
  expect(c.room().project).toBe(process.cwd());
  expect(c.slot("claude")?.run).toBe(a.run);
  expect(c.slot("codex")?.run).toBe(b.run);
  expect(c.workspace()?.projects).not.toContain(project);
  expect(c.output()).not.toContain("A question");
});

test("a missing project keeps its history accessible without falling back to the server directory", async () => {
  const c = await connect(launch().url);
  const project = join(temporaryDirectory(), "removable");
  mkdirSync(project);
  c.send({ type: "project", room: c.room().id, project });
  await c.wait(() => c.room().project === project);
  const room = c.room().id;
  const recipient = await c.start("agy");
  c.send({ type: "send", room, turn: crypto.randomUUID(), text: "Save me", recipients: [recipient] });
  await c.wait(() => c.room().turns[0]?.replies[0]?.status === "complete");
  c.send({ type: "stop", room, run: recipient.run });
  await c.wait(() => !c.slot("agy")?.run);
  c.send({ type: "project", room, project: null });
  await c.wait(() => c.room().project === null);
  rmSync(project, { recursive: true });
  c.send({ type: "project", room: c.room().id, project });
  await c.wait(() => c.room().project === project);
  expect(c.recent().map((r) => r.id)).toEqual([room]);
  c.send({ type: "select", room });
  await c.wait(() => c.room().id === room);
  await c.rejects({
    type: "send",
    room,
    turn: crypto.randomUUID(),
    text: "Do not send elsewhere",
    recipients: [{ agent: "agy" }],
  });
  expect(c.room().turns).toHaveLength(1);
  expect(c.slot("agy")?.run).toBeUndefined();
  c.send({ type: "move", room, project: null, from: project, runs: [] });
  await c.wait(() => c.room().project === null);
  await c.start("agy");
  expect(c.output()).not.toContain("Do not send elsewhere");
});

test("serve the UI on loopback and reject foreign origins, hosts and unknown commands", async () => {
  const { url } = launch();
  expect(url.hostname).toBe("127.0.0.1");
  const home = await fetch(url);
  expect(await home.text()).toContain("Agents Council");
  const attempts: HeadersInit[] = [
    {},
    { origin: "https://other.invalid" },
    { origin: url.origin, host: "foreign.invalid" },
  ];
  for (const headers of attempts) {
    const response = await fetch(new URL("ws", url), { headers });
    expect(response.status).toBe(403);
  }
  const client = await connect(url);
  await client.rejects({ type: "start", agent: "shell" as Agent, room: client.room().id });
  expect(client.room().slots.every((s) => !s.run)).toBeTrue();
});

test("summoning stays blocked through setup and connects once the prompt is clear", async () => {
  const server = serveCouncil(0, process.cwd(), (agent) => [process.execPath, fixture, agent, "setup"]);
  servers.push(server);
  const client = await connect(server.url);
  const room = client.room().id;
  const agent = "claude";
  client.send({ type: "start", room, agent });
  await client.wait(() => !!client.slot(agent)?.run);
  const run = client.slot(agent)?.run;
  if (!run) throw new Error("Missing session");
  await client.watch(run);
  await client.wait(() => client.output().includes("Select login method") && client.slot(agent)?.attention === "login");
  const turn = crypto.randomUUID();
  client.send({ type: "send", turn, room, recipients: [{ agent, run }], text: "cancel me" });
  await client.wait(() => client.room().turns[0]?.replies[0]?.status === "queued");
  expect(client.output()).not.toContain("cancel me");
  client.send({ type: "release", turn, room, run });
  await client.rejects({ type: "confirmPrompt", room, run });
  expect(client.room().turns[0]?.replies[0]?.status).toBe("cancelled");
  expect(client.slot(agent)?.ready).toBeFalse();
  client.send({ type: "input", room, run, data: "\r" });
  await client.wait(() => !!client.slot(agent)?.ready);
  expect(client.slot(agent)?.run).toBe(run);
  expect(client.output()).not.toContain("cancel me");
});

test("Claude accepts a message and a follow-up at an example prompt without manual review", async () => {
  const server = serveCouncil(0, process.cwd(), (agent) => [process.execPath, fixture, agent, "suggestion"]);
  servers.push(server);
  const c = await connect(server.url);
  const target = await c.start("claude");
  const room = c.room().id;
  expect(c.output()).toContain('Try "edit index.ts to…"');
  const before = c.output().length;
  c.send({ type: "resize", room, run: target.run, cols: 44, rows: 33 });
  await c.wait(() => c.output().length > before && !!c.slot("claude")?.ready);
  for (const text of ["Hey", "One more question"]) {
    const turn = crypto.randomUUID();
    c.send({ type: "send", turn, room, text, recipients: [target] });
    const reply = () => c.room().turns.find((t) => t.id === turn)?.replies[0];
    await c.wait(() => reply()?.status === "complete" && !!c.slot("claude")?.ready);
    expect(reply()?.acknowledged).toBeTrue();
    expect(reply()?.text).toBe("Reply from claude ✓");
  }
  c.send({ type: "input", room, run: target.run, data: 'Try "edit index.ts to…"\x1b[1G\x1b[2C' });
  await c.wait(() => c.output().includes("\x1b[1G") && !c.slot("claude")?.ready);
  c.send({
    type: "send",
    turn: crypto.randomUUID(),
    room,
    text: "Leave the draft alone",
    recipients: [target],
  });
  await c.wait(() => c.room().turns[2]?.replies[0]?.status === "queued");
  expect(c.output()).not.toContain("Leave the draft alone");
});

test("each agent receives one copy after its own setup, even when the sender switches chats", async () => {
  const server = serveCouncil(0, process.cwd(), (agent) => [
    process.execPath,
    fixture,
    agent,
    agent === "claude" ? "idle" : "trust",
  ]);
  servers.push(server);
  const c = await connect(server.url);
  const room = c.room().id;
  await c.start("claude");
  for (const agent of ["codex", "agy"] as const) c.send({ type: "start", room, agent });
  await c.wait(() => c.slot("codex")?.attention === "hooks" && c.slot("agy")?.attention === "folder");
  const recipients = c
    .room()
    .slots.filter((s) => s.member)
    .map(({ agent, run }) => {
      if (!run) throw new Error("Missing session");
      return { agent, run };
    });
  const group = { type: "send" as const, turn: crypto.randomUUID(), room, text: "For everyone", recipients };
  c.send(group);
  const statuses = () => c.room().turns[0]?.replies.map((r) => r.status);
  await c.wait(() => statuses()?.[0] === "complete");
  expect(statuses()).toEqual(["complete", "queued", "queued"]);
  c.send({ type: "create" });
  await c.wait(() => c.room().id !== room);
  const viewer = await connect(server.url, room);
  for (const { agent, run } of recipients.slice(1)) {
    await viewer.watch(run);
    expect(viewer.output()).not.toContain("For everyone");
    await viewer.rejects({ type: "confirmPrompt", room, run });
    viewer.send({ type: "input", room, run, data: "\r" });
    await viewer.wait(() => !!viewer.slot(agent)?.ready);
    expect(viewer.slot(agent)?.attention).toBeUndefined();
    expect(viewer.output().match(/For everyone/g)).toHaveLength(1);
  }
  expect(c.room().turns).toHaveLength(0);
  expect(viewer.room().turns[0]?.replies.every((r) => r.status === "complete")).toBeTrue();
  await viewer.rejects(group);
});

test("the first agent to stream can finish last without moving receipts, even after restart", async () => {
  const store = storage();
  const server = serveCouncil(0, process.cwd(), (agent) => [process.execPath, fixture, agent, "order"], store);
  servers.push(server);
  const c = await connect(server.url);
  const room = c.room().id;
  const recipients = [];
  for (const agent of originalAgents) recipients.push(await c.start(agent));
  c.send({ type: "sharing", room, sharing: "next" });
  c.send({ type: "send", turn: crypto.randomUUID(), room, text: "Compare answers", recipients });
  const replies = () => c.room().turns[0]?.replies ?? [];
  const order = () => timeline(c.room().turns).map(({ post }) => post?.agent ?? "you");
  await c.wait(() => replies()[0]?.text === "Reply from claude");
  expect(replies()[0]?.finishedAt).toBeUndefined();
  await c.wait(() => replies()[2]?.status === "complete");
  expect(replies()[0]?.status).toBe("waiting");
  expect(order()).toEqual(["you", "codex", "agy", "claude"]);
  await c.wait(() => replies()[0]?.status === "complete");
  expect(order()).toEqual(["you", "codex", "agy", "claude"]);
  expect(replies().map((r) => r.agent)).toEqual([...originalAgents]);
  expect(replies().every((r) => r.acknowledged && r.finishedAt)).toBeTrue();
  await server.stop();
  servers.splice(servers.indexOf(server), 1);
  const saved = store.load()[0];
  if (!saved) throw Error("Missing test chat");
  expect(timeline(saved.turns).map(({ post }) => post?.agent ?? "you")).toEqual(order());
}, 10000);

test("one message to all terminals, independent receipts, and a targeted follow-up", async () => {
  const client = await connect(launch().url);
  const room = client.room().id;
  const recipients = [];
  for (const agent of agents) recipients.push(await client.start(agent));
  const turn = crypto.randomUUID();
  const send = { type: "send" as const, turn, room, text: "review this", recipients };
  client.send(send);
  const replies = () => client.room().turns[0]?.replies ?? [];
  await client.wait(() => replies().length === agents.length);
  expect(replies().some((r) => r.acknowledged)).toBeFalse();
  const second = crypto.randomUUID();
  client.send({ ...send, turn: second, text: "next in order" });
  await client.wait(() => client.room().turns.length === 2);
  expect(client.room().turns[1]?.replies.every((r) => r.status === "queued")).toBeTrue();
  await client.wait(() => replies().every((r) => r.status === "complete"));
  expect(replies().map((r) => r.text)).toEqual(agents.map((agent) => `Reply from ${agent} ✓`));
  expect(replies().every((r) => r.acknowledged)).toBeTrue();
  expect(client.output()).toContain("[ack=");
  expect(client.output()).toContain("[done=");
  await client.rejects(send);
  await client.wait(() => !!client.room().turns[1]?.replies.every((r) => r.status === "complete"));
  await client.watch(client.slot("codex")?.run ?? "");
  expect(client.output().indexOf("next in order")).toBeGreaterThan(client.output().indexOf("review this"));
  client.send({ ...send, turn: crypto.randomUUID(), recipients: recipients.slice(0, 1) });
  await client.wait(() => client.room().turns[2]?.replies[0]?.status === "complete");
  await client.wait(() => !!client.room().turns[2]?.replies.every((r) => r.status === "complete"));
  expect(client.room().turns[2]?.to).toEqual(["claude"]);
  expect(client.room().turns[2]?.replies.map((r) => r.text)).toEqual(
    agents.map((id) => (id === "claude" ? "Reply from claude ✓" : "")),
  );
});

test("direct input, resize, reconnect and restart retain the right target", async () => {
  const { url } = launch();
  const a = await connect(url);
  const room = a.room().id;
  const { run } = await a.start("codex");
  expect(a.output()).toContain(process.cwd());
  const first = a.output().match(/ready · (\d+)/)?.[1];
  expect(first).toBeTruthy();
  a.send({ type: "resize", room, run, cols: 85, rows: 25 });
  a.send({ type: "input", room, run, data: "hello" });
  await a.wait(() => a.output().includes("hello") && !a.slot("codex")?.ready);
  a.send({
    type: "send",
    turn: crypto.randomUUID(),
    room,
    recipients: [{ agent: "codex", run }],
    text: "do not interrupt",
  });
  await a.wait(() => a.room().turns[0]?.replies[0]?.status === "queued");
  expect(a.output()).not.toContain("do not interrupt");
  await a.rejects({ type: "confirmPrompt", room, run });
  a.send({ type: "input", room, run, data: "\r" });
  await a.wait(() => a.output().includes("85 columns"));
  await a.wait(() => !!a.slot("codex")?.ready);
  expect(a.output()).toContain("do not interrupt");
  a.close();
  const b = await connect(url, room);
  await b.watch(run);
  expect(b.output()).toContain("85 columns");
  expect(b.output()).toContain(`ready · ${first}`);
  b.send({ type: "input", room, run, data: "exit\r" });
  await b.wait(() => !b.slot("codex")?.run);
  expect(b.slot("codex")?.error).toBe("Stopped unexpectedly.");
  const next = await b.start("codex");
  expect(next.run).not.toBe(run);
  await b.rejects({ type: "input", room, run, data: "stale" });
  b.send({ type: "stop", room, run: next.run });
  await b.wait(() => !b.slot("codex")?.run);
});

test("rooms and browser selections are independent, with no partial sends to invalid targets", async () => {
  const { url } = launch();
  const a = await connect(url);
  const b = await connect(url);
  const old = a.room().id;
  const target = await a.start("claude");
  expect(b.room().id).not.toBe(old);
  const blank = b.room().id;
  b.send({ type: "create" });
  await b.wait(() => b.room().id !== blank);
  const room = b.room().id;
  expect(a.room().id).toBe(old);
  const other = await b.start("agy");
  await b.rejects({ type: "watch", room, run: target.run });
  await b.rejects({ type: "stop", room: old, run: target.run });
  await b.rejects({ type: "send", room, turn: crypto.randomUUID(), recipients: [other, target], text: "invalid" });
  expect(b.room().turns).toHaveLength(0);
  expect(b.slot("agy")?.ready).toBeTrue();
  b.send({ type: "close", room });
  await b.wait(() => b.room().id !== room);
  expect(b.room().slots.some((s) => s.member)).toBeFalse();
  expect(b.room().id).not.toBe(old);
  expect(a.slot("claude")?.run).toBe(target.run);
  await b.rejects({ type: "watch", room: b.room().id, run: target.run });
  b.send({ type: "select", room: old });
  await b.wait(() => b.room().id === old);
  await b.watch(target.run);
  b.send({ type: "unwatch", room, run: other.run });
  b.send({ type: "input", room: old, run: target.run, data: "still attached\r" });
  await b.wait(() => b.output().includes("still attached"));
});

test("unanswered or interrupted requests cannot create a receipt or block the next session", async () => {
  const client = await connect(launch().url);
  const room = client.room().id;
  const target = await client.start("agy");
  const turn = crypto.randomUUID();
  client.send({ type: "send", room, turn, recipients: [target], text: "ignore this" });
  await client.wait(() => client.output().includes("ignore this"));
  await Bun.sleep(200);
  client.send({ type: "release", room, run: target.run, turn });
  await client.wait(() => client.room().turns[0]?.replies[0]?.status === "interrupted");
  expect(client.room().turns[0]?.replies[0]?.acknowledged).toBeFalse();
  client.send({ type: "stop", room, run: target.run });
  await client.wait(() => !client.slot("agy")?.run);
  const next = await client.start("agy");
  client.send({ type: "send", room, turn: crypto.randomUUID(), recipients: [next], text: "pause here" });
  await client.wait(() => !!client.room().turns[1]?.replies[0]?.acknowledged);
  client.send({ type: "stop", room, run: next.run });
  await client.wait(() => client.room().turns[1]?.replies[0]?.status === "interrupted");
  expect(client.room().turns[1]?.replies[0]?.text).toBeUndefined();
});

test("an unavailable CLI keeps a first group message from starting a partial chat", async () => {
  const server = serveCouncil(0, process.cwd(), (agent) => {
    if (agent === "agy") throw new Error("Missing agent");
    return [process.execPath, fixture, agent];
  });
  servers.push(server);
  const c = await connect(server.url);
  const room = c.room().id;
  expect(
    c
      .workspace()
      ?.catalog?.filter((entry) => entry.unavailable)
      .map((entry) => entry.id),
  ).toEqual(["agy"]);
  expect(c.workspace()?.catalog?.find((entry) => entry.id === "pi")?.icon).toBe("π");
  const message = { type: "send" as const, room, turn: crypto.randomUUID(), text: "first message" };
  await c.rejects({ ...message, recipients: agents.map((agent) => ({ agent })) });
  expect(c.room().turns).toHaveLength(0);
  expect(c.room().slots.some((slot) => slot.member || slot.run)).toBeFalse();
  expect(c.recent()).toHaveLength(0);
  c.send({ ...message, recipients: [{ agent: "claude" }] });
  await c.wait(() => c.room().turns[0]?.replies[0]?.status === "complete");
});

test("cancel one waiting copy and stop the process without passing its queue to a replacement", async () => {
  const c = await connect(launch().url);
  const room = c.room().id;
  const target = await c.start("codex");
  const post = (text: string) => {
    const turn = crypto.randomUUID();
    c.send({ type: "send", turn, room, text, recipients: [target] });
    return turn;
  };
  post("pause here");
  await c.wait(() => !!c.room().turns[0]?.replies[0]?.acknowledged);
  const cancelled = post("cancel me");
  post("left behind");
  const states = () => c.room().turns.map((t) => t.replies[0]?.status);
  await c.wait(() => c.room().turns.length === 3);
  c.send({ type: "release", room, run: target.run, turn: cancelled });
  await c.wait(() => states()[1] === "cancelled");
  expect(states()).toEqual(["waiting", "cancelled", "queued"]);
  c.send({ type: "stop", room, run: target.run });
  await c.wait(() => !c.slot("codex")?.run);
  expect(states()).toEqual(["interrupted", "cancelled", "cancelled"]);
  await c.start("codex");
  expect(c.output()).not.toContain("cancel me");
  expect(c.output()).not.toContain("left behind");
});

test("an unavailable CLI leaves the rest of the workspace usable", async () => {
  const server = serveCouncil(0, process.cwd(), () => {
    throw new Error("Not installed");
  });
  servers.push(server);
  const client = await connect(server.url);
  client.send({ type: "start", room: client.room().id, agent: "agy" });
  await client.wait(() => !!client.slot("agy")?.error);
  expect(client.slot("agy")?.error).toEqual("Not installed");
  expect(client.room().slots.some((slot) => slot.run)).toBeFalse();
});

test("do not press Enter for an unconfirmed paste or accept a stale release", async () => {
  const client = await connect(launch().url);
  const room = client.room().id;
  const target = await client.start("codex");
  const turn = crypto.randomUUID();
  client.send({ type: "send", room, turn, recipients: [target], text: "hidden paste" });
  const reply = () => client.room().turns[0]?.replies[0];
  await client.wait(() => !!reply()?.needsEnter);
  client.send({ type: "release", room, run: target.run, turn: crypto.randomUUID() });
  await Bun.sleep(100);
  expect(reply()?.status).toBe("waiting");
  expect(reply()?.acknowledged).toBeFalse();
  client.send({ type: "input", room, run: target.run, data: "\r" });
  await client.wait(() => reply()?.status === "complete");
  expect(reply()?.text).toBe("Reply from codex ✓");
  await client.wait(() => !!client.slot("codex")?.ready);
});

test("shutdown closes the real fixture process even with its browser disconnected", async () => {
  const server = launch();
  const client = await connect(server.url);
  await client.start("claude");
  const pid = Number(client.output().match(/ready · (\d+)/)?.[1]);
  expect(pid).toBeGreaterThan(1);
  client.close();
  await server.stop();
  servers.splice(servers.indexOf(server), 1);
  expect(() => process.kill(pid, 0)).toThrow();
});

test("opening and creating chats is empty, while recents keep project history and saved participants", async () => {
  const store = storage();
  const start = () => {
    const server = serveCouncil(0, process.cwd(), (a) => [process.execPath, fixture, a], store);
    servers.push(server);
    return server;
  };
  const server = start();
  const a = await connect(server.url);
  expect(a.recent()).toHaveLength(0);
  const old = a.room().id;
  const target = await a.start("claude");
  a.send({ type: "send", turn: crypto.randomUUID(), room: old, recipients: [target], text: "A first\nmessage" });
  await a.wait(() => a.room().turns[0]?.replies[0]?.status === "complete");
  expect(a.room().name).toBe("A first message");
  const b = await connect(server.url);
  expect(b.room().id).not.toBe(old);
  expect(b.room().slots.some((s) => s.member)).toBeFalse();
  expect(b.recent().map((r) => r.id)).toEqual([old]);
  a.send({ type: "create" });
  await a.wait(() => a.room().id !== old);
  expect(a.room().slots.some((s) => s.member)).toBeFalse();
  const second = a.room().id;
  a.send({
    type: "send",
    turn: crypto.randomUUID(),
    room: second,
    recipients: [{ agent: "codex" }],
    text: "New topic",
  });
  await a.wait(() => a.room().turns[0]?.replies[0]?.status === "complete");
  expect(a.recent().map((r) => r.id)).toEqual([second, old]);
  a.send({ type: "select", room: old });
  await a.wait(() => a.room().id === old);
  a.send({ type: "send", turn: crypto.randomUUID(), room: old, recipients: [target], text: "Follow up" });
  await a.wait(() => a.room().turns[1]?.replies[0]?.status === "complete");
  expect(a.recent().map((r) => r.id)).toEqual([old, second]);
  expect(a.room().name).toBe("A first message");
  await server.stop();
  servers.splice(servers.indexOf(server), 1);
  const restored = start();
  const c = await connect(restored.url);
  expect(c.recent().map((r) => r.id)).toEqual([old, second]);
  expect(c.room().turns).toHaveLength(0);
  expect(c.room().slots.some((s) => s.run || s.member)).toBeFalse();
  c.send({ type: "select", room: old });
  await c.wait(() => c.room().id === old);
  expect(c.slot("claude")?.member).toBeTrue();
  expect(c.slot("claude")?.run).toBeUndefined();
  expect(c.room().turns[1]?.replies[0]?.text).toBe("Reply from claude ✓");
  await c.rejects({ type: "send", room: old, turn: crypto.randomUUID(), text: "stale", recipients: [target] });
  c.send({
    type: "send",
    turn: crypto.randomUUID(),
    room: old,
    recipients: [{ agent: "claude" }],
    text: "Only this new message",
  });
  await c.wait(() => c.room().turns[2]?.replies[0]?.status === "complete");
  const run = c.slot("claude")?.run;
  if (!run) throw Error("Missing session");
  await c.watch(run);
  expect(c.output()).toContain("Only this new message");
  expect(c.output()).not.toContain("Follow up");
  c.send({ type: "close", room: old });
  await c.wait(() => c.room().id !== old);
  await Bun.sleep(200);
  expect(store.load().map((r) => r.id)).toEqual([second]);
}, 10000);

test("only chat text survives a restart, with no executable queue, terminal scrollback or cross-project leakage", async () => {
  const store = storage();
  const server = serveCouncil(0, process.cwd(), (a) => [process.execPath, fixture, a], store);
  servers.push(server);
  const c = await connect(server.url);
  const target = await c.start("codex");
  const room = c.room().id;
  c.send({ type: "input", room, run: target.run, data: "private terminal input\r" });
  await c.wait(() => c.output().includes("private terminal input") && !!c.slot("codex")?.ready);
  for (const text of ["pause here", "queued text"])
    c.send({ type: "send", turn: crypto.randomUUID(), room, recipients: [target], text });
  await c.wait(() => !!c.room().turns[0]?.replies[0]?.acknowledged && c.room().turns.length === 2);
  expect(c.room().turns[1]?.replies[0]?.status).toBe("queued");
  await server.stop();
  servers.splice(servers.indexOf(server), 1);
  const restored = store.load();
  expect(restored[0]?.turns.map((t) => t.replies[0]?.status)).toEqual(["interrupted", "cancelled"]);
  expect(JSON.stringify(restored)).not.toContain(target.run);
  const root = stores.at(-1);
  if (!root) throw Error("Missing test store");
  const dir = join(root, readdirSync(root)[0] ?? "");
  const file = join(dir, `${room}.json`);
  expect(readFileSync(file, "utf8")).not.toContain("private terminal input");
  expect(statSync(file).mode & 0o077).toBe(0);
  expect(new History(join(process.cwd(), "other"), root).load()).toHaveLength(0);
});

test("everyone sees the address, only speakers answer and each peer reaction has a hard stop", async () => {
  const store = storage();
  const server = serveCouncil(0, process.cwd(), (agent) => [process.execPath, fixture, agent, "discussion"], store);
  servers.push(server);
  const c = await connect(server.url);
  const room = c.room().id;
  expect(c.room().sharing).toBe("immediate");
  const claude = await c.start("claude");
  const codex = await c.start("codex");
  await c.start("agy");
  const message = {
    type: "send" as const,
    turn: crypto.randomUUID(),
    room,
    text: "Review this proposal.",
    recipients: [claude],
  };
  c.send(message);
  const first = () => c.room().turns[0];
  await c.wait(() => first()?.followUps?.filter((p) => p.status === "complete").length === 2);
  expect(first()?.to).toEqual(["claude"]);
  const original = first()?.replies[0];
  if (!original) throw Error("Missing primary answer");
  expect(original.receipts).toEqual({ codex: "read", agy: "read" });
  expect(first()?.followUps?.every((p) => !p.receipts)).toBeTrue();
  expect(first()?.replies.map((r) => r.text)).toEqual(["Reply from claude ✓", "", ""]);
  expect(first()?.replies.every((r) => r.acknowledged)).toBeTrue();
  expect(first()?.followUps?.map((r) => r.replyTo)).toEqual([original.ref, original.ref]);
  expect(first()?.followUps?.every((r) => r.text && !r.text.includes("[reply="))).toBeTrue();
  // This fixture always tries to reply. Give a mistaken third round time to start.
  await Bun.sleep(650);
  expect(c.room().turns).toHaveLength(1);
  expect(first()?.followUps).toHaveLength(2);
  expect(c.output().match(/\[msg=/g)).toHaveLength(2);
  expect(c.output()).toContain("The human is addressing Claude Code");
  expect(c.output()).toContain("You are observing");
  expect(c.output()).toContain("Final peer round");
  expect(c.output()).toContain(`[reply=${original.ref}]`);
  expect(c.output()).toContain("Reply from claude ✓");
  expect(originalAgents.every((a) => c.slot(a)?.ready)).toBeTrue();

  const peer = first()?.followUps?.find((r) => r.agent === "codex");
  if (!peer) throw Error("Missing peer reply");
  const follow = {
    ...message,
    turn: crypto.randomUUID(),
    recipients: [codex],
    text: "Please expand.",
    replyTo: peer.ref,
  };
  await c.rejects({ ...follow, replyTo: "aaaaaaaaaaaa" });
  const other = await connect(server.url);
  await other.rejects({ ...follow, room: other.room().id, recipients: [{ agent: "codex" }] });
  c.send(follow);
  await c.wait(() => c.room().turns[1]?.followUps?.filter((p) => p.status === "complete").length === 2);
  // The explicit parent is carried separately from the other peer quotes.
  expect(first()?.followUps?.find((p) => p.ref === peer.ref)?.receipts).toEqual({ claude: "read", agy: "read" });
  expect(first()?.followUps?.find((p) => p.agent === "agy")?.receipts).toEqual({ claude: "read", codex: "read" });
  expect(first()?.replies[0]?.receipts).toEqual(original.receipts);
  expect(c.room().turns[1]?.replyTo).toBe(peer.ref);
  expect(c.room().turns[1]?.to).toEqual(["codex"]);
  expect(c.output()).toContain("Human replying to:");
  expect(c.output()).toContain(`"ref":"${peer.ref}"`);
  expect(c.output()).toContain("The human is addressing Codex");
  expect(c.output().match(/This is a shared terminal chat/g)).toHaveLength(1);
  await server.stop();
  servers.splice(servers.indexOf(server), 1);
  const history = store.load()[0];
  expect(history?.turns[0]?.followUps?.find((p) => p.ref === peer.ref)?.replyTo).toBe(original.ref);
  expect(history?.turns[0]?.replies[0]?.receipts).toEqual({ codex: "read", agy: "read" });
  expect(history?.turns[0]?.followUps?.find((p) => p.ref === peer.ref)?.receipts).toEqual({
    claude: "read",
    agy: "read",
  });
  expect(history?.turns[1]?.replyTo).toBe(peer.ref);
  expect(history?.turns[1]?.to).toEqual(["codex"]);
  expect(history?.slots.some((s) => s.run)).toBeFalse();
}, 10000);

test("deferred sharing is per chat and gives the next human send only unseen peer messages", async () => {
  const store = storage();
  const server = serveCouncil(0, process.cwd(), (agent) => [process.execPath, fixture, agent], store);
  servers.push(server);
  const c = await connect(server.url);
  const room = c.room().id;
  c.send({ type: "sharing", room, sharing: "next" });
  await c.wait(() => c.room().sharing === "next");
  const other = await connect(server.url);
  expect(other.room().sharing).toBe("immediate");
  const claude = await c.start("claude");
  const codex = await c.start("codex");
  const post = (text: string) =>
    c.send({ type: "send", turn: crypto.randomUUID(), room, text, recipients: [claude, codex] });
  const done = (i: number) => c.wait(() => !!c.room().turns[i]?.replies.every((r) => r.status === "complete"));
  post("What do you suggest?");
  await done(0);
  expect(c.room().turns[0]?.followUps).toBeUndefined();
  expect(c.room().turns[0]?.replies.every((r) => !r.receipts)).toBeTrue();
  expect(c.output()).not.toContain("Reply from claude");
  post("stay silent");
  await done(1);
  expect(c.room().turns[1]?.replies.every((r) => r.acknowledged && !r.text)).toBeTrue();
  expect(c.room().turns[0]?.replies.map((r) => r.receipts)).toEqual([{ codex: "read" }, { claude: "read" }]);
  expect(c.output()).toContain('"from":"Claude Code"');
  expect(c.output()).toContain("Reply from claude ✓");
  expect(c.output()).not.toContain('"from":"Codex"');
  post("One more");
  await done(2);
  expect(c.room().turns[1]?.replies.every((r) => !r.receipts)).toBeTrue();
  expect(c.room().turns[2]?.replies.every((r) => !r.receipts)).toBeTrue();
  expect(c.output().match(/Reply from claude/g)).toHaveLength(1);
  expect(c.output().match(/\[msg=/g)).toHaveLength(3);
  expect(c.output()).not.toContain("Final peer round");
  await server.stop();
  servers.splice(servers.indexOf(server), 1);
  expect(store.load()[0]?.sharing).toBe("next");
}, 8000);

test("peer receipts wait for submission and never turn blue without an acknowledgement", async () => {
  const store = storage();
  const server = serveCouncil(0, process.cwd(), (agent) => [process.execPath, fixture, agent], store);
  servers.push(server);
  const c = await connect(server.url);
  const room = c.room().id;
  const claude = await c.start("claude");
  const codex = await c.start("codex");
  const recipients = [claude, codex];
  c.send({ type: "sharing", room, sharing: "next" });
  c.send({ type: "send", turn: crypto.randomUUID(), room, recipients, text: "Compare approaches" });
  const answers = () => c.room().turns[0]?.replies;
  await c.wait(() => !!answers()?.every((r) => r.status === "complete"));
  const turn = crypto.randomUUID();
  c.send({ type: "send", turn, room, recipients, text: "hidden paste then ignore this" });
  await c.wait(() => !!c.room().turns[1]?.replies.every((r) => r.needsEnter));
  expect(answers()?.every((r) => !r.receipts)).toBeTrue();
  c.send({ type: "input", room, run: codex.run, data: "\r" });
  await c.wait(() => answers()?.[0]?.receipts?.codex === "sent");
  expect(answers()?.[1]?.receipts).toBeUndefined();
  c.send({ type: "release", room, run: codex.run, turn });
  await c.wait(() => c.room().turns[1]?.replies[1]?.status === "interrupted");
  await server.stop();
  servers.splice(servers.indexOf(server), 1);
  const saved = store.load()[0]?.turns[0]?.replies;
  expect(saved?.[0]?.receipts).toEqual({ codex: "sent" });
  expect(saved?.[1]?.receipts).toBeUndefined();
});

test("a greeting only the named agent should answer stays quiet for the others, even in a small terminal", async () => {
  const c = await connect(launch().url);
  const room = c.room().id;
  const claude = await c.start("claude");
  const codex = await c.start("codex");
  c.send({ type: "resize", room, run: codex.run, cols: 35, rows: 12 });
  c.send({ type: "send", turn: crypto.randomUUID(), room, text: "hey Claude!", recipients: [claude, codex] });
  await c.wait(() => c.room().turns[0]?.followUps?.[0]?.status === "complete");
  const turn = c.room().turns[0];
  expect(turn?.to).toEqual(["claude"]);
  expect(turn?.replies.map((p) => p.text)).toEqual(["Reply from claude ✓", ""]);
  expect(turn?.replies.every((p) => p.acknowledged)).toBeTrue();
  expect(turn?.followUps?.[0]?.text).toBe("");
  expect(turn?.replies[0]?.receipts).toEqual({ codex: "read" });
  expect(c.output()).toContain("Reply from claude ✓");
  expect(c.slot("codex")?.ready).toBeTrue();
});

test("a stalled CLI cannot block peer sharing or trigger a new round upon release", async () => {
  const server = serveCouncil(0, process.cwd(), (agent) => [
    process.execPath,
    fixture,
    agent,
    agent === "agy" ? "stall" : "discussion",
  ]);
  servers.push(server);
  const c = await connect(server.url);
  const room = c.room().id;
  const turn = crypto.randomUUID();
  const recipients = [];
  for (const agent of originalAgents) recipients.push(await c.start(agent));
  const stuck = c.slot("agy")?.run;
  if (!stuck) throw Error("Missing process");
  c.send({ type: "send", room, turn, text: "Compare approaches", recipients });
  await c.wait(() => c.room().turns[0]?.followUps?.filter((r) => r.status === "complete").length === 2);
  const current = () => c.room().turns[0];
  expect(current()?.replies[2]?.status).toBe("waiting");
  expect(current()?.replies.map((p) => p.receipts)).toEqual([{ codex: "read" }, { claude: "read" }, undefined]);
  expect(current()?.followUps?.every((p) => p.replyTo)).toBeTrue();
  expect(c.output()).not.toContain("Final peer round");
  c.send({ type: "release", room, run: stuck, turn });
  await c.wait(() => current()?.replies[2]?.status === "interrupted");
  expect(current()?.followUps).toHaveLength(2);
  expect(c.room().turns).toHaveLength(1);
});

test("older chat files get usable references and a default sharing mode without replay", async () => {
  const store = storage();
  const room = crypto.randomUUID();
  const root = stores.at(-1);
  if (!root) throw Error("Missing store");
  const file = join(root, readdirSync(root)[0] ?? "", `${room}.json`);
  writeFileSync(
    file,
    JSON.stringify({
      id: room,
      name: "Earlier chat",
      members: ["codex"],
      turns: [
        {
          id: crypto.randomUUID(),
          text: "Hello",
          time: 5,
          replies: [{ agent: "codex", acknowledged: true, status: "complete", text: "Original answer" }],
        },
      ],
    }),
  );
  const loaded = store.load()[0];
  if (!loaded) throw Error("Failed to load chat");
  const ref = loaded.turns[0]?.replies[0]?.ref;
  expect(loaded.turns[0]?.replies[0]?.receipts).toBeUndefined();
  expect(ref).toMatch(/^[a-f0-9]{12}$/);
  expect(loaded.sharing).toBe("immediate");
  expect(loaded.slots.some((s) => s.run)).toBeFalse();
  store.save(loaded);
  expect(store.load()[0]?.turns[0]?.replies[0]?.ref).toBe(ref);
});

test("a tool trace stays in the CLI and never reaches a peer or history", async () => {
  const store = storage();
  const server = serveCouncil(0, process.cwd(), (a) => [process.execPath, fixture, a, "trace"], store);
  servers.push(server);
  const c = await connect(server.url);
  const codex = await c.start("codex");
  const claude = await c.start("claude");
  c.send({ type: "send", turn: crypto.randomUUID(), room: c.room().id, text: "Compare", recipients: [codex, claude] });
  await c.wait(() => c.room().turns[0]?.followUps?.filter((r) => r.status === "complete").length === 2);
  expect(c.output()).toContain("Reply from codex");
  expect(c.output()).not.toContain("private listing");
  expect(JSON.stringify(c.room())).not.toContain("private listing");
  expect(JSON.stringify(store.load())).not.toContain("private listing");
  await c.watch(codex.run);
  expect(c.output()).toContain("private listing");
});

test("new chats inherit each agent's settings across restarts without changing existing conversations", async () => {
  const root = temporaryDirectory();
  const runServer = () => {
    const server = serveCouncil(
      0,
      process.cwd(),
      (a) => [process.execPath, fixture, a, "normal"],
      new History(process.cwd(), root),
    );
    servers.push(server);
    return server;
  };
  const server = runServer();
  const c = await connect(server.url);
  const room = c.room().id;
  const choices = [
    ["claude", "sonnet", "high", "Applied Sonnet 5.5 high"],
    ["codex", "gpt-6.3-astra", "medium", "Applied GPT-6.3-Astra medium"],
    ["agy", "gemini-4-neon", "xhigh", "Applied Gemini 4 Neon xhigh"],
  ] as const;
  const recipients = [];
  for (const [agent, model, effort, confirmation] of choices) {
    c.send({ type: "configure", room, agent, preferences: { model, effort } });
    await c.wait(() => c.slot(agent)?.preferences?.model === model);
    expect(c.slot(agent)?.run).toBeUndefined();
    recipients.push(await c.start(agent));
    expect(c.output()).toContain(confirmation);
  }
  c.send({ type: "sharing", room, sharing: "next" });
  c.send({ type: "send", room, turn: crypto.randomUUID(), recipients, text: "Hi" });
  await c.wait(() => c.room().turns[0]?.replies.filter((r) => r.status === "complete").length === 3);
  await server.stop();
  servers.splice(servers.indexOf(server), 1);
  const second = runServer();
  const restored = await connect(second.url);
  expect(restored.room().slots.some((s) => s.member || s.run)).toBeFalse();
  for (const [agent, model, effort] of choices) expect(restored.slot(agent)?.preferences).toEqual({ model, effort });
  const preferences = { model: "gpt-6.2-sol", effort: "max" };
  restored.send({ type: "configure", room: restored.room().id, agent: "codex", preferences });
  await restored.wait(() => restored.slot("codex")?.preferences?.model === preferences.model);
  restored.send({ type: "select", room });
  await restored.wait(() => restored.room().id === room);
  for (const [agent, model, effort] of choices) expect(restored.slot(agent)?.preferences).toEqual({ model, effort });
  restored.send({
    type: "send",
    turn: crypto.randomUUID(),
    room,
    recipients: choices.map(([agent]) => ({ agent })),
    text: "Follow up",
  });
  await restored.wait(() => restored.room().turns[1]?.replies.filter((r) => r.status === "complete").length === 3);
  for (const [agent, , , confirmation] of choices) {
    const run = restored.slot(agent)?.run;
    if (!run) throw Error("Missing session");
    await restored.watch(run);
    expect(restored.output()).toContain(confirmation);
  }
  restored.send({ type: "create" });
  await restored.wait(() => restored.room().id !== room);
  expect(restored.slot("codex")?.preferences).toEqual(preferences);
  expect(restored.slot("claude")?.preferences).toEqual({ model: "sonnet", effort: "high" });
}, 10000);

test("settings saved before the first message follow new chats across projects and can be reset", async () => {
  const root = temporaryDirectory();
  const app = serveCouncil(0, process.cwd(), undefined, new History(process.cwd(), root));
  servers.push(app);
  const first = await connect(app.url);
  const other = await connect(app.url);
  const preferences = { model: "gemini-4-neon", effort: "xhigh" };
  first.send({ type: "configure", room: first.room().id, agent: "agy", preferences });
  await first.wait(() => !!first.slot("agy")?.preferences);
  expect(other.slot("agy")?.preferences).toBeUndefined();
  first.send({ type: "project", room: first.room().id, project: null });
  await first.wait(() => first.room().project === null);
  const reopened = new History(process.cwd(), root);
  expect(reopened.current).toBeNull();
  expect(reopened.defaults?.agy).toEqual(preferences);
  expect(reopened.loadAll()).toHaveLength(0);
  const blank = await connect(app.url);
  expect(blank.slot("agy")?.preferences).toEqual(preferences);
  const reset = { model: "", effort: "" };
  blank.send({ type: "configure", room: blank.room().id, agent: "agy", preferences: reset });
  await blank.wait(() => blank.slot("agy")?.preferences?.model === "");
  const old = other.room().id;
  other.send({ type: "create" });
  await other.wait(() => other.room().id !== old);
  expect(other.room().project).toBe(process.cwd());
  expect(other.slot("agy")?.preferences).toEqual(reset);
  expect(new History(process.cwd(), root).defaults?.agy).toEqual(reset);
  expect(first.slot("agy")?.preferences).toEqual(preferences);
});

test("existing installs seed defaults once from the latest supported choice per agent", () => {
  const root = temporaryDirectory();
  const store = new History(process.cwd(), root);
  const old = { model: "gpt-6.2-sol", effort: "high" };
  const latest = { model: "gpt-6.3-astra", effort: "max" };
  const claude = { model: "opus", effort: "medium" };
  for (const [time, project, preferences] of [
    [1, process.cwd(), old],
    [2, null, latest],
    [3, null, { model: "retired", effort: "" }],
  ] as const) {
    store.save({
      id: crypto.randomUUID(),
      project,
      sharing: "next",
      name: "Saved",
      slots: [
        { agent: "codex", ready: false, preferences },
        { agent: "claude", ready: false, preferences: time === 1 ? claude : undefined },
      ],
      turns: [{ id: crypto.randomUUID(), time, text: "Hello", replies: [] }],
    });
  }
  const rooms = store.loadAll();
  expect(store.defaults).toEqual({ codex: latest, claude });
  const original = rooms.find((r) => r.project);
  if (!original?.turns[0]) throw Error("Missing original chat");
  original.turns[0].time = 4;
  store.save(original);
  const reopened = new History(process.cwd(), root);
  reopened.loadAll();
  expect(reopened.defaults).toEqual({ codex: latest, claude });
});

test("a failed settings save leaves the running agent and defaults unchanged", async () => {
  const root = temporaryDirectory();
  const app = serveCouncil(0, process.cwd(), (a) => [process.execPath, fixture, a], new History(process.cwd(), root));
  servers.push(app);
  const c = await connect(app.url);
  const original = await c.start("codex");
  mkdirSync(join(root, "projects.json"));
  await c.rejects({
    type: "configure",
    room: c.room().id,
    ...original,
    preferences: { model: "gpt-6.2-sol", effort: "high" },
  });
  expect(c.slot("codex")?.run).toBe(original.run);
  expect((await connect(app.url)).slot("codex")?.preferences).toBeUndefined();
});

test("folder access, model selection and the first question happen in order in the same terminal", async () => {
  const app = serveCouncil(0, process.cwd(), (agent) => [process.execPath, fixture, agent, "folder"]);
  servers.push(app);
  const c = await connect(app.url);
  const room = c.room().id;
  const agent = "codex";
  c.send({ type: "configure", room, agent, preferences: { model: "gpt-6.2-sol", effort: "ultra" } });
  c.send({ type: "send", room, turn: crypto.randomUUID(), text: "First question", recipients: [{ agent }] });
  await c.wait(() => !!c.slot(agent)?.trustPath);
  const run = c.slot(agent)?.run;
  if (!run) throw Error("Missing session");
  await c.watch(run);
  expect(c.output()).not.toContain("/model");
  expect(c.output()).not.toContain("[msg=");
  c.send({ type: "trust", room, run, path: process.cwd(), accept: true });
  await c.wait(() => c.room().turns[0]?.replies[0]?.status === "complete");
  expect(c.output()).toMatch(/Folder accepted[\s\S]*\/model[\s\S]*Applied GPT-6.2-Sol ultra[\s\S]*First question/);
  expect(c.output().match(/\[msg=\w+\]/g)).toHaveLength(1);
  expect(c.slot(agent)?.run).toBe(run);
});

test("an unexpected approval during /model holds the question until the user finishes and confirms", async () => {
  const app = serveCouncil(0, process.cwd(), (agent) => [process.execPath, fixture, agent, "model-blocked"]);
  servers.push(app);
  const c = await connect(app.url);
  const room = c.room().id;
  const { agent, run } = await c.start("claude");
  expect(c.output()).not.toContain("/model");
  c.send({ type: "configure", room, agent, run, preferences: { model: "sonnet", effort: "high" } });
  c.send({ type: "send", room, turn: crypto.randomUUID(), text: "Wait for me", recipients: [{ agent, run }] });
  await c.wait(() => c.slot(agent)?.attention === "model");
  expect(c.output()).toContain("Allow this command?");
  expect(c.room().turns[0]?.replies[0]?.status).toBe("queued");
  const confirm = { type: "confirmPrompt" as const, room, run };
  await c.rejects(confirm);
  c.send({ type: "input", room, run, data: "\x1b" });
  await c.wait(() => !!c.slot(agent)?.canConfirm);
  expect(c.output()).not.toContain("[msg=");
  c.send(confirm);
  await c.wait(() => c.room().turns[0]?.replies[0]?.status === "complete");
  expect(c.slot(agent)?.run).toBe(run);
});

test("only idle agents can switch, with valid settings and a matching current run", async () => {
  const app = launch();
  const c = await connect(app.url);
  const room = c.room().id;
  const configure = {
    type: "configure" as const,
    room,
    agent: "codex" as const,
    preferences: { model: "gpt-6.2-sol", effort: "high" },
  };
  for (const model of ["--help", "sonnet", "__proto__", "constructor"]) {
    await c.rejects({ ...configure, preferences: { model, effort: "high" } });
  }
  await c.rejects({ ...configure, agent: "agy", preferences: { model: "gemini-4-carbon", effort: "xhigh" } });
  await c.rejects({ ...configure, preferences: { model: "", effort: "high --help" } });
  expect((await connect(app.url)).slot("codex")?.preferences).toBeUndefined();
  const claude = await c.start("claude");
  const old = await c.start("codex");
  await c.rejects(configure);
  c.send({ ...configure, run: old.run });
  await c.wait(() => c.slot("codex")?.attention === "switching");
  await c.rejects({ ...configure, run: old.run });
  await c.wait(() => !!c.slot("codex")?.ready);
  expect(c.slot("codex")?.run).toBe(old.run);
  expect(c.slot("claude")?.run).toBe(claude.run);
  await c.rejects({ ...configure, run: crypto.randomUUID() });
  const run = c.slot("codex")?.run;
  if (!run) throw Error("Missing session");
  await c.watch(run);
  c.send({ type: "input", room, run, data: "my draft" });
  await c.wait(() => c.output().includes("my draft") && !c.slot("codex")?.ready);
  await c.rejects({ ...configure, run, preferences: { model: "", effort: "" } });
  c.send({ type: "send", turn: crypto.randomUUID(), room, recipients: [{ agent: "codex", run }], text: "Queued" });
  await c.wait(() => !!c.room().turns[0]?.replies.some((r) => r.status === "queued"));
  await c.rejects({ ...configure, run });
  expect(c.slot("codex")?.run).toBe(run);
  expect(c.output()).toContain("my draft");
  expect((await connect(app.url)).slot("codex")?.preferences).toEqual(configure.preferences);
});

test("a startup placeholder cannot receive the first message ahead of a hooks prompt", async () => {
  const server = serveCouncil(0, process.cwd(), (a) => [process.execPath, fixture, a, "loading"]);
  servers.push(server);
  const c = await connect(server.url);
  const room = c.room().id;
  c.send({ type: "send", turn: crypto.randomUUID(), room, recipients: [{ agent: "codex" }], text: "A first question" });
  const reply = () => c.room().turns[0]?.replies[0];
  await c.wait(() => c.slot("codex")?.attention === "hooks");
  const run = c.slot("codex")?.run;
  if (!run) throw Error("Missing session");
  await c.watch(run);
  expect(reply()?.status).toBe("queued");
  expect(c.output()).not.toContain("A first question");
  c.send({ type: "input", room, run, data: "\r" });
  await c.wait(() => reply()?.status === "complete");
  expect(c.output().match(/A first question/g)).toHaveLength(1);
});

test("Antigravity can accept the next turn at a repeated gray placeholder, while typed text blocks it", async () => {
  const server = serveCouncil(0, process.cwd(), (a) => [process.execPath, fixture, a, "suggestion"]);
  servers.push(server);
  const c = await connect(server.url);
  const recipient = await c.start("agy");
  const room = c.room().id;
  for (const text of ["First", "Second"]) {
    const turn = crypto.randomUUID();
    c.send({ type: "send", turn, room, text, recipients: [recipient] });
    await c.wait(
      () =>
        c.room().turns.at(-1)?.id === turn &&
        c.room().turns.at(-1)?.replies[0]?.status === "complete" &&
        !!c.slot("agy")?.ready,
    );
  }
  c.send({
    type: "input",
    room,
    run: recipient.run,
    data: "Auto mode: edits & safe commands auto-approved (shift+tab to cycle)\x1b[1G\x1b[2C",
  });
  await c.wait(() => c.output().includes("\x1b[1G") && !c.slot("agy")?.ready);
  c.send({ type: "send", turn: crypto.randomUUID(), room, text: "Wait for the draft", recipients: [recipient] });
  await c.wait(() => c.room().turns[2]?.replies[0]?.status === "queued");
  expect(c.output()).not.toContain("Wait for the draft");
});

test("Codex skips the optional startup review and sends a queued message only at the idle prompt", async () => {
  const server = serveCouncil(0, process.cwd(), (a) => [process.execPath, fixture, a, "hooks"]);
  servers.push(server);
  const c = await connect(server.url);
  const room = c.room().id;
  c.send({ type: "send", turn: crypto.randomUUID(), room, recipients: [{ agent: "codex" }], text: "A queued message" });
  await c.wait(() => c.room().turns[0]?.replies[0]?.status === "complete" && !!c.slot("codex")?.ready);
  const run = c.slot("codex")?.run;
  if (!run) throw Error("Missing session");
  await c.watch(run);
  expect(c.output()).toContain("Skipped with Escape");
  expect(c.output().match(/A queued message/g)).toHaveLength(1);
  expect(c.sawReview()).toBeFalse();
});

test("a repeated review and the same screen in another CLI wait for the user", async () => {
  const server = serveCouncil(0, process.cwd(), (a) => [process.execPath, fixture, a, "repeat-hooks"]);
  servers.push(server);
  const c = await connect(server.url);
  for (const agent of ["codex", "claude"] as const) {
    c.send({ type: "start", room: c.room().id, agent });
    await c.wait(() => c.slot(agent)?.attention === "hooks");
    const run = c.slot(agent)?.run;
    if (!run) throw Error("Missing session");
    await c.watch(run);
    expect(c.output()).toContain("Hooks need review");
    expect(c.slot(agent)?.ready).toBeFalse();
  }
});

test("leave a hook review opened by the user in an active terminal alone", async () => {
  const c = await connect(launch().url);
  const { run } = await c.start("codex");
  c.send({ type: "input", room: c.room().id, run, data: "open review\r" });
  await c.wait(() => c.slot("codex")?.attention === "hooks");
  expect(c.output()).toContain("Hooks need review");
  expect(c.slot("codex")?.ready).toBeFalse();
});
