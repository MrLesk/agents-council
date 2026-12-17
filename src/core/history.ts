import { agentIds } from "../agents/registry";
import { agentId, profiles } from "../agents/catalog";
import { createHash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  realpathSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { homedir } from "node:os";
import { isAbsolute, join } from "node:path";
import { cleanAnswer } from "./answer";
import { z } from "zod";
import {
  attachment,
  folder,
  preferences,
  validPreferences,
  newReference,
  reference,
  sharing,
  type Attachment,
  type Project,
  type Reply,
  type Room,
  type Turn,
} from "./protocol";

const absolute = folder.refine(isAbsolute);
const savedReply = z.object({
  ref: reference.default(newReference),
  finishedAt: z.number().optional(),
  receipts: z.partialRecord(agentId, z.enum(["sent", "read"])).optional(),
  agent: agentId,
  status: z.enum(["complete", "cancelled", "interrupted"]),
  acknowledged: z.boolean(),
  text: z
    .string()
    .transform((text) => cleanAnswer(text))
    .optional(),
  replyTo: reference.optional(),
});

const agentSettings = z.partialRecord(agentId, preferences);
const transcript = z.object({
  id: z.uuid(),
  name: z.string(),
  sharing: sharing.default("immediate"),
  settings: agentSettings.optional(),
  members: z.array(agentId),
  turns: z.array(
    z.object({
      id: z.uuid(),
      text: z.string(),
      files: z.array(attachment.extend({ path: absolute })).optional(),
      time: z.number(),
      to: z.array(agentId).optional(),
      replyTo: reference.optional(),
      replies: z.array(savedReply),
      followUps: z.array(savedReply).optional(),
    }),
  ),
});

function saveReply({ ref, agent, status, acknowledged, text, replyTo, finishedAt, receipts }: Reply) {
  return {
    ref,
    finishedAt,
    receipts,
    agent,
    acknowledged,
    replyTo,
    status: status === "queued" ? "cancelled" : status === "waiting" ? "interrupted" : status,
    text: status === "complete" ? text : undefined,
  };
}

function writeJson(file: string, value: unknown) {
  const temp = `${file}.${crypto.randomUUID()}.tmp`;
  try {
    writeFileSync(temp, JSON.stringify(value), { flag: "wx", mode: 0o600 });
    renameSync(temp, file);
  } finally {
    rmSync(temp, { force: true });
  }
}

const projectList = z.object({
  projects: z.array(absolute),
  current: absolute.nullable(),
  defaults: agentSettings.optional().catch({}),
});

function recentFirst(a: Room, b: Room) {
  return (b.turns.at(-1)?.time ?? 0) - (a.turns.at(-1)?.time ?? 0);
}

export class History {
  private readonly index: string;
  projects: string[];
  current: Project;
  defaults?: z.infer<typeof agentSettings>;

  constructor(
    private readonly initial: string,
    private readonly root = join(homedir(), ".agents-council", "chats"),
    { prepare = true } = {},
  ) {
    this.projects = [initial];
    this.current = initial;
    // Shell questions can read model preferences without creating a project on disk.
    if (prepare) mkdirSync(this.directory(initial), { recursive: true, mode: 0o700 });
    if (existsSync(root)) this.root = realpathSync(root);
    this.index = join(this.root, "projects.json");
    if (existsSync(this.index)) {
      try {
        const { projects, current, defaults } = projectList.parse(JSON.parse(readFileSync(this.index, "utf8")));
        this.projects = [...new Set([...projects, ...(current ? [current] : []), initial])];
        this.current = current;
        this.defaults = defaults;
        if (defaults) {
          for (const agent of agentIds()) {
            const pair = defaults[agent];
            if (pair && !validPreferences(agent, pair)) delete defaults[agent];
          }
        }
      } catch {
        console.warn("Could not load the project list. Add a folder again to see its chats.");
      }
    }
  }

  private directory(project: Project) {
    return join(this.root, project === null ? "no-folder" : createHash("sha256").update(project).digest("hex"));
  }

  cwd({ project, id }: Pick<Room, "project" | "id">) {
    return project ?? join(this.root, "scratch", id);
  }

  remember(current: Project, defaults = this.defaults) {
    const projects = current && !this.projects.includes(current) ? [...this.projects, current] : this.projects;
    writeJson(this.index, { projects, current, defaults });
    this.projects = projects;
    this.current = current;
    this.defaults = defaults;
  }

  loadAll() {
    const rooms = [...this.projects, null].flatMap((project) => this.load(project));
    // Older versions only saved settings per chat. Use the most recent chat
    // with an explicit choice for each agent until the first defaults are saved.
    if (!this.defaults && rooms.length) {
      const defaults: z.infer<typeof agentSettings> = {};
      for (const room of rooms.toSorted(recentFirst)) {
        for (const { agent, preferences } of room.slots) {
          if (preferences && validPreferences(agent, preferences)) defaults[agent] ??= preferences;
        }
      }
      this.defaults = defaults;
      try {
        this.remember(this.current);
      } catch {
        console.warn("Couldn’t save model defaults. Check your folder permissions.");
      }
    }
    return rooms;
  }

  // Keep unavailable members and settings on disk without offering to launch them.
  private missing = new WeakMap<Room, { members: string[]; settings: z.infer<typeof agentSettings> }>();
  load(project: Project = this.initial): Room[] {
    const directory = this.directory(project);
    if (!existsSync(directory)) return [];
    const rooms: Room[] = [];
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      if (!entry.isFile() || !entry.name.endsWith(".json")) continue;
      try {
        const transcriptPath = join(directory, entry.name);
        const { id, name, members, turns, sharing, settings } = transcript.parse(
          JSON.parse(readFileSync(transcriptPath, "utf8")),
        );
        if (entry.name !== `${id}.json` || !turns.length) throw new Error("Invalid chat");
        const room: Room = {
          project,
          transcriptPath,
          id,
          name,
          sharing,
          turns,
          slots: agentIds().map((agent) => ({
            agent,
            member: members.includes(agent),
            ready: false,
            preferences: settings?.[agent],
          })),
        };
        this.missing.set(room, {
          members: members.filter((id) => !profiles.has(id)),
          settings: Object.fromEntries(Object.entries(settings ?? {}).filter(([id]) => !profiles.has(id))),
        });
        rooms.push(room);
      } catch {
        console.warn("Could not load saved chat", entry.name);
      }
    }
    return rooms.sort(recentFirst);
  }

  save(room: Room) {
    if (!room.turns.length) return;
    // The disk copy is a transcript. It cannot deliver or retry a message.
    const missing = this.missing.get(room);
    const chat = {
      id: room.id,
      name: room.name,
      sharing: room.sharing,
      settings: {
        ...missing?.settings,
        ...Object.fromEntries(room.slots.filter((s) => s.preferences).map((s) => [s.agent, s.preferences])),
      },
      members: [...room.slots.filter((s) => s.member).map((s) => s.agent), ...(missing?.members ?? [])],
      turns: room.turns.map(({ id, text, files, time, to, replyTo, replies, followUps }) => ({
        id,
        text,
        files,
        time,
        to,
        replyTo,
        replies: replies.map(saveReply),
        followUps: followUps?.map(saveReply),
      })),
    };
    const directory = this.directory(room.project);
    mkdirSync(directory, { recursive: true, mode: 0o700 });
    const file = join(directory, `${room.id}.json`);
    writeJson(file, chat);
    room.transcriptPath = file;
  }

  // Keep copies outside the project. Moving a chat must not change the paths given to its agents.
  saveWithFiles(room: Room, turn: Turn, files: Attachment[], bytes: Uint8Array) {
    const root = join(this.root, `files-${room.id}`);
    mkdirSync(root, { recursive: true, mode: 0o700 });
    if (realpathSync(root) !== root) throw new Error("Invalid attachment folder.");
    const directory = join(root, turn.id);
    mkdirSync(directory, { mode: 0o700 });
    try {
      let offset = 0;
      turn.files = files.map(({ name, size }, index) => {
        // Only a simple extension reaches the filesystem. Even identical names get distinct paths.
        const extension = /\.[a-z0-9]{1,16}$/i.exec(name)?.[0] ?? "";
        const path = join(directory, `${index + 1}${extension}`);
        writeFileSync(path, bytes.subarray(offset, offset + size), { flag: "wx", mode: 0o600 });
        offset += size;
        return { name, size, path };
      });
      this.save(room);
    } catch (error) {
      rmSync(directory, { recursive: true, force: true });
      throw error;
    }
  }

  move(room: Room, project: Project) {
    if (!room.turns.length) return this.remember(project);
    // Flush recent replies before moving the one copy of this transcript.
    this.save(room);
    const file = `${room.id}.json`;
    const source = join(this.directory(room.project), file);
    const destination = join(this.directory(project), file);
    mkdirSync(this.directory(project), { recursive: true, mode: 0o700 });
    if (existsSync(destination)) throw new Error("This chat already exists in that project.");
    renameSync(source, destination);
    try {
      this.remember(project);
      room.transcriptPath = destination;
    } catch (error) {
      renameSync(destination, source);
      throw error;
    }
  }

  remove(room: Room) {
    rmSync(join(this.root, `files-${room.id}`), { recursive: true, force: true });
    rmSync(join(this.directory(room.project), `${room.id}.json`), { force: true });
  }
}
