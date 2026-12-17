import { z } from "zod";
import type { AgentProfile } from "./adapter";

// A transcript can outlive an installed adapter. Only registered IDs can run.
export const agentId = z
  .string()
  .regex(/^[a-z][a-z0-9-]{0,47}$/)
  .refine((id) => !Object.hasOwn(Object.prototype, id));

// The browser gets this data on connection. Adapter code stays on the server.
export type CatalogEntry = AgentProfile & { unavailable?: boolean };
export const profiles = new Map<string, CatalogEntry>();

export function profile(id: string): CatalogEntry {
  return profiles.get(id) ?? { id, name: id, color: "#b6b9c9" };
}

export function nameOf(id: string) {
  return profile(id).name;
}

const participants = new Intl.ListFormat("en", { type: "conjunction" });
export function agentNames(ids: string[]) {
  return participants.format(ids.map(nameOf));
}

export const effortNames: Record<string, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
  xhigh: "Extra high",
  max: "Max",
  ultra: "Ultra",
  persistent: "Persistent",
};
