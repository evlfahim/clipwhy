import type { ClipEntry } from "./index.js";

export const MAX_WHY_LENGTH = 280;

export function validateWhy(why: unknown): string {
  if (typeof why !== "string") throw new TypeError("why must be a string");
  const trimmed = why.trim();
  if (trimmed.length > MAX_WHY_LENGTH) throw new RangeError(`why exceeds ${MAX_WHY_LENGTH} chars`);
  return trimmed;
}

export function suggestWhy(entry: Pick<ClipEntry, "content" | "sourceApp">): string {
  const app = entry.sourceApp && entry.sourceApp !== "unknown" ? entry.sourceApp : "unknown app";
  const firstLine = entry.content.split(/\r?\n/).map((l) => l.trim()).find((l) => l) ?? "";
  const snippet = firstLine.length > 60 ? firstLine.slice(0, 57) + "..." : firstLine;
  return `Copied from ${app}: ${snippet}`;
}

export function setWhy(entry: ClipEntry, why: string): ClipEntry {
  return { ...entry, why: validateWhy(why) };
}

export function autoWhy(entry: ClipEntry): ClipEntry {
  return { ...entry, why: validateWhy(suggestWhy(entry)) };
}
