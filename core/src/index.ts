export const CORE_VERSION = "0.2.0";

export interface ClipEntry {
  id: string;
  content: string;
  sourceApp: string;
  timestamp: string;
  why: string;
  pinned: boolean;
  sensitive: boolean;
}

export function createClip(input: Omit<ClipEntry, "id" | "timestamp" | "pinned" | "sensitive"> & Partial<Pick<ClipEntry, "id" | "timestamp" | "pinned" | "sensitive">>): ClipEntry {
  return {
    id: input.id ?? crypto.randomUUID(),
    content: input.content,
    sourceApp: input.sourceApp,
    timestamp: input.timestamp ?? new Date().toISOString(),
    why: input.why,
    pinned: input.pinned ?? false,
    sensitive: input.sensitive ?? false
  };
}

export * from "./capture.js";
export * from "./store.js";
export * from "./provenance.js";
export * from "./search.js";
export * from "./export.js";
export * from "./pin.js";
