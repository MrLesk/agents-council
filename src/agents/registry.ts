import { z } from "zod";
import { agentId, profiles } from "./catalog";
import type { AgentAdapter } from "./adapter";
import claude from "./claude";
import codex from "./codex";
import antigravity from "./antigravity";
import pi from "./pi";

const label = z
  .string()
  .trim()
  .min(1)
  .max(80)
  .regex(/^[^\p{Cc}\p{Bidi_Control}[\],]+$/u);
const color = z.string().regex(/^#[0-9a-f]{6}$/i);
const key = z
  .string()
  .min(1)
  .max(96)
  .regex(/^[\w./:-]+$/)
  .refine((value) => !Object.hasOwn(Object.prototype, value));
const levels = z.array(key);
const profileSchema = z.object({
  id: agentId,
  name: label,
  color,
  icon: z
    .union([
      label.max(3),
      z
        .array(
          z.object({
            path: z.string().min(1).max(4096),
            width: z.number().positive().max(32),
            color: color.optional(),
          }),
        )
        .min(1)
        .max(32),
    ])
    .optional(),
  models: z.record(key, label).optional(),
  efforts: levels.optional(),
  modelEfforts: z.record(key, levels).optional(),
});
const schema = profileSchema
  .extend({
    command: z
      .string()
      .regex(/^[a-zA-Z0-9][a-zA-Z0-9._-]*$/)
      .optional(),
    colorHints: z.boolean().optional(),
    inspect: z.function({
      input: [z.unknown()],
      output: z.enum([
        "ready",
        "blocked",
        "unknown",
        "login",
        "folder",
        "approval",
        "choice",
        "busy",
        "setup",
        "hooks",
      ]),
    }),
    formatMessage: z.function({ input: [z.unknown()], output: z.string() }).optional(),
    pasted: z.function({ input: [z.unknown(), z.unknown()], output: z.boolean() }).optional(),
    replyLine: z.function({ input: [z.unknown()], output: z.string() }).optional(),
    folder: z
      .function({
        input: [z.unknown(), z.unknown()],
        output: z.object({ selected: z.boolean(), acceptFirst: z.boolean() }).optional(),
      })
      .optional(),
    escape: z.function({ input: [z.unknown()], output: z.enum(["update", "hooks"]).optional() }).optional(),
    configure: z
      .function({
        input: [z.unknown()],
        output: z.function({
          input: [z.unknown(), z.unknown()],
          output: z.union([z.literal(true), z.string().min(1)]).optional(),
        }),
      })
      .optional(),
  })
  .strict();

const adapters = new Map<string, AgentAdapter>();

export function agentIds() {
  return [...adapters.keys()];
}

export function findAgent(value: string) {
  const wanted = value.toLowerCase();
  for (const { id, name } of profiles.values()) if (id === wanted || name.toLowerCase() === wanted) return id;
}

export function adapterFor(id: string) {
  const adapter = adapters.get(id);
  if (!adapter) throw new Error("Unknown agent. Run council agent list to see installed agents.");
  return adapter;
}

export function register(value: unknown, expectedId?: string) {
  const result = schema.safeParse(value);
  if (!result.success)
    throw new Error(
      `Invalid adapter. Check ${result.error.issues.map((i) => i.path.join(".") || "the default export").join(", ")}.`,
    );
  const adapter: AgentAdapter = result.data;
  const { id, name, models, efforts, modelEfforts, configure } = adapter;
  if (expectedId && id !== expectedId) throw new Error("Adapter ID does not match the installed file.");
  if (findAgent(id) || findAgent(name)) throw new Error("An agent already uses that ID or name.");
  if ((models || efforts || modelEfforts) && !configure)
    throw new Error("Provide configure() to support model and reasoning settings.");
  if (Object.keys(modelEfforts ?? {}).some((model) => !models || !Object.hasOwn(models, model)))
    throw new Error("Unknown model in modelEfforts.");
  adapters.set(id, adapter);
  profiles.set(id, profileSchema.parse(adapter));
  return adapter;
}

for (const adapter of [claude, codex, antigravity, pi]) register(adapter);
