import type { ClipEntry } from "./index.js";
import type { ClipStore } from "./store.js";

export const PASSWORD_MANAGER_APPS = [
  "1password", "bitwarden", "lastpass", "keeper", "dashlane",
  "1password 7", "bitwarden_rs", "keepass", "keepassxc", "enpass",
  "1password password manager", "bitwarden password manager"
];

export function isPasswordManagerApp(sourceApp: string): boolean {
  const a = (sourceApp ?? "").toLowerCase();
  return PASSWORD_MANAGER_APPS.some((p) => a.includes(p));
}

export function isSensitiveEntry(entry: Pick<ClipEntry, "sensitive" | "sourceApp">): boolean {
  return entry.sensitive === true || isPasswordManagerApp(entry.sourceApp);
}

export function filterSensitive(entries: ClipEntry[]): ClipEntry[] {
  return entries.filter((e) => !isSensitiveEntry(e));
}

export function sortPinnedFirst(entries: ClipEntry[]): ClipEntry[] {
  return [...entries].sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    return b.timestamp.localeCompare(a.timestamp);
  });
}

export async function togglePin(store: ClipStore, id: string): Promise<ClipEntry> {
  const all = await store.list();
  const entry = all.find((e) => e.id === id);
  if (!entry) throw new Error(`clip not found: ${id}`);
  return store.update(id, { pinned: !entry.pinned });
}

export async function setPinned(store: ClipStore, id: string, pinned: boolean): Promise<ClipEntry> {
  return store.update(id, { pinned });
}
