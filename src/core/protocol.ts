import { z } from "zod";

export const agents = ["claude", "codex", "agy"] as const;
export type Agent = (typeof agents)[number];
export const names: Record<Agent, string> = { claude: "Claude Code", codex: "Codex", agy: "Antigravity" };
// Presets use the model names accepted by each local CLI. Empty values leave
// the decision to that CLI. Keep this table shared by the picker and launcher.
export const models: Record<Agent, Record<string, string>> = {
  claude: { opus: "Opus", sonnet: "Sonnet", fable: "Fable", haiku: "Haiku" },
  codex: { "gpt-6.3-astra": "GPT-6.3-Astra", "gpt-6.2-sol": "GPT-6.2-Sol", "gpt-6.2-astra": "GPT-6.2-Astra" },
  agy: {
    "gemini-4-neon": "Gemini 4 Neon",
    "gemini-4-carbon": "Gemini 4 Carbon",
    "gemini-4-hydrogen": "Gemini 4 Hydrogen",
    "gemini-pro-orchestrator-neon": "Orchestrator (Neon)",
    "gemini-pro-orchestrator": "Orchestrator (Carbon)",
    "gemini-pro-orchestrator-argon": "Orchestrator (Argon)",
    "claude-opus-5-5": "Claude Opus 5.5",
    "claude-sonnet-5-5": "Claude Sonnet 5.5",
  },
};
export const effortNames: Record<string, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
  xhigh: "Extra high",
  max: "Max",
  ultra: "Ultra",
  persistent: "Persistent",
};
export function efforts(agent: Agent, model: string) {
  const standard = ["low", "medium", "high"];
  if (agent === "agy") {
    if (model.startsWith("gemini-pro-orchestrator")) return [];
    return model === "gemini-4-neon" || model === "gemini-4-hydrogen" ? [...standard, "xhigh"] : standard;
  }
  const extended = [...standard, "xhigh", "max"];
  if (agent === "claude") return extended;
  return model === "gpt-6.3-astra" ? [...extended, "ultra", "persistent"] : [...extended, "ultra"];
}
export const preferences = z.object({ model: z.string(), effort: z.string() }).strict();
export type Preferences = z.infer<typeof preferences>;

export function validPreferences(agent: Agent, { model, effort }: Preferences) {
  return (!model || Object.hasOwn(models[agent], model)) && (!effort || efforts(agent, model).includes(effort));
}

export function sessionArgs(agent: Agent, settings: Preferences = { model: "", effort: "" }) {
  if (!validPreferences(agent, settings))
    throw new Error(`Choose a supported model and reasoning level for ${names[agent]}.`);
  const { model, effort } = settings;
  const args = model ? ["--model", model] : [];
  if (effort) {
    if (agent === "codex") args.push("-c", `model_reasoning_effort="${effort}"`);
    else args.push("--effort", effort);
  }
  return args;
}

export const messageLimit = 8000;
export const attachmentBytes = 25 * 1024 * 1024;
export const attachment = z
  .object({
    name: z
      .string()
      .min(1, "Give the file a name before attaching it.")
      .max(255, "Use file names up to 255 characters long.")
      .refine(
        (name) => name !== "." && name !== ".." && !/[/\\\p{Cc}\p{Bidi_Control}]/u.test(name),
        "Rename the file without slashes or hidden characters.",
      ),
    size: z.int().nonnegative(),
  })
  .strict();
export const attachmentList = z
  .array(attachment)
  .min(1)
  .max(10, "Attach up to 10 files per message.")
  .refine(
    (files) => files.reduce((total, file) => total + file.size, 0) <= attachmentBytes,
    "Attach up to 25 MB per message.",
  );
export type Attachment = z.infer<typeof attachment>;

export const roomNameLimit = 70;
export const columns = { min: 20, max: 400 };
export const rows = { min: 6, max: 140 };

export const sharing = z.enum(["immediate", "next"]);
export const reference = z.string().regex(/^[0-9a-f]{12}$/);
export const newReference = () => crypto.randomUUID().slice(-12);

// Two terminals can finish in the same millisecond. Keep the order the server saw.
let lastMessageTime = 0;
export function nextMessageTime() {
  lastMessageTime = Math.max(Date.now(), lastMessageTime + 1);
  return lastMessageTime;
}

const id = z.uuid();
export const folder = z
  .string()
  .min(1)
  .max(4096)
  .regex(/^[^\0\r\n]+$/);
const project = folder.nullable();
export type Project = z.infer<typeof project>;
export type FolderListing = { path: string; parent: string | null; folders: string[] };
const nonEmpty = z.string().trim().min(1);
const target = z.object({ agent: z.enum(agents), run: id.optional() });
const size = {
  cols: z.int().min(columns.min).max(columns.max),
  rows: z.int().min(rows.min).max(rows.max),
};
export const command = z.discriminatedUnion("type", [
  z.object({ type: z.literal("create"), name: nonEmpty.max(roomNameLimit).optional() }),
  z.object({ type: z.literal("project"), room: id, project }),
  z.object({ type: z.literal("move"), room: id, from: project, project, runs: z.array(id).max(agents.length) }),
  z.object({ type: z.literal("sharing"), room: id, sharing }),
  z.object({ type: z.literal("select"), room: id }),
  z.object({ type: z.literal("close"), room: id }),
  z.object({ type: z.literal("start"), room: id, agent: z.enum(agents), project: project.optional() }),
  z.object({ type: z.literal("configure"), room: id, agent: z.enum(agents), run: id.optional(), preferences }),
  z.object({ type: z.literal("watch"), room: id, run: id }),
  z.object({ type: z.literal("unwatch"), room: id, run: id }),
  z.object({ type: z.literal("input"), room: id, run: id, data: z.string().min(1).max(65536) }),
  z.object({ type: z.literal("resize"), room: id, run: id, ...size }),
  z.object({ type: z.literal("confirmPrompt"), room: id, run: id }),
  z.object({ type: z.literal("trust"), room: id, run: id, path: folder, accept: z.boolean() }),
  z.object({ type: z.literal("stop"), room: id, run: id }),
  z.object({ type: z.literal("release"), room: id, run: id, turn: id, followUp: z.boolean().optional() }),
  z
    .object({
      type: z.literal("send"),
      project: project.optional(),
      turn: id,
      room: id,
      recipients: z.array(target).min(1).max(agents.length),
      text: z.string().trim().max(messageLimit),
      files: attachmentList.optional(),
      replyTo: reference.optional(),
    })
    .refine(({ text, files }) => !!text || !!files),
]);
export type Command = z.infer<typeof command>;

export interface Slot {
  preferences?: Preferences;
  agent: Agent;
  run?: string;
  member?: boolean;
  ready: boolean;
  starting?: boolean;
  canConfirm?: boolean;
  trustPath?: string;
  attention?: "hooks" | "folder" | "login" | "setup" | "approval" | "choice" | "busy";
  error?: string;
}

export interface Reply {
  ref: string;
  finishedAt?: number;
  replyTo?: string;
  receipts?: Partial<Record<Agent, "sent" | "read">>;
  agent: Agent;
  acknowledged: boolean;
  status: "queued" | "waiting" | "complete" | "interrupted" | "cancelled";
  needsEnter?: boolean;
  text?: string;
}

export interface Turn {
  id: string;
  text: string;
  files?: (Attachment & { path: string })[];
  time: number;
  to?: Agent[];
  replyTo?: string;
  replies: Reply[];
  followUps?: Reply[];
}

export function posts(turn: Turn) {
  return turn.followUps ? [...turn.replies, ...turn.followUps] : turn.replies;
}

// Receipts belong to their original turn even if the answer arrives after another question.
export function timeline(turns: Turn[]) {
  const rows: { time: number; turn: Turn; post?: Reply }[] = [];
  for (const turn of turns) {
    rows.push({ time: turn.time, turn });
    for (const post of posts(turn)) {
      if (!post.text?.trim()) continue;
      // Older transcripts have no finish times. A stable sort keeps those answers in saved order.
      const time = post.status === "waiting" ? Infinity : (post.finishedAt ?? turn.time);
      rows.push({ time, turn, post });
    }
  }
  return rows.sort((a, b) => a.time - b.time);
}

export interface Room {
  project: Project;
  transcriptPath?: string;
  sharing: z.infer<typeof sharing>;
  id: string;
  name: string;
  slots: Slot[];
  turns: Turn[];
}

export type Workspace = {
  type: "workspace";
  cwd: string;
  projects: string[];
  rooms: { id: string; name: string; members: Agent[] }[];
  room: Room;
};

export type Event =
  | Workspace
  | { type: "error"; message: string }
  | { type: "screen"; run: string; cols: number; rows: number; data: string }
  | { type: "output"; run: string; data: string }
  | { type: "size"; run: string; cols: number; rows: number };
