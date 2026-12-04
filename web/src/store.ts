import type { ClipEntry, ClipStore } from "@clipwhy/core";

export class LocalStorageClipStore implements ClipStore {
  constructor(private key = "clipwhy.clips") {}
  private read(): ClipEntry[] {
    try { return JSON.parse(localStorage.getItem(this.key) ?? "[]"); } catch { return []; }
  }
  private write(entries: ClipEntry[]) { localStorage.setItem(this.key, JSON.stringify(entries)); }
  async list() { return this.read(); }
  async add(entry: ClipEntry) { const e = this.read(); e.push(entry); this.write(e); return entry; }
  async update(id: string, patch: Partial<ClipEntry>) {
    const e = this.read(); const i = e.findIndex(x => x.id === id);
    if (i === -1) throw new Error(`clip not found: ${id}`);
    e[i] = { ...e[i], ...patch, id }; this.write(e); return e[i];
  }
  async remove(id: string) {
    const e = this.read(); const next = e.filter(x => x.id !== id);
    if (next.length === e.length) return false; this.write(next); return true;
  }
}
