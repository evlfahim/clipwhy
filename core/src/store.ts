import { readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname } from "node:path";
import type { ClipEntry } from "./index.js";

export interface ClipStore {
  list(): Promise<ClipEntry[]>;
  add(entry: ClipEntry): Promise<ClipEntry>;
  update(id: string, patch: Partial<ClipEntry>): Promise<ClipEntry>;
  remove(id: string): Promise<boolean>;
}

export class JsonClipStore implements ClipStore {
  constructor(private readonly file: string) {}

  private async read(): Promise<ClipEntry[]> {
    try {
      const raw = await readFile(this.file, "utf8");
      const data = JSON.parse(raw);
      return Array.isArray(data) ? data : [];
    } catch (err: any) {
      if (err?.code === "ENOENT") return [];
      throw err;
    }
  }

  private async write(entries: ClipEntry[]): Promise<void> {
    await mkdir(dirname(this.file), { recursive: true });
    await writeFile(this.file, JSON.stringify(entries, null, 2), "utf8");
  }

  async list(): Promise<ClipEntry[]> {
    return this.read();
  }

  async add(entry: ClipEntry): Promise<ClipEntry> {
    const entries = await this.read();
    entries.push(entry);
    await this.write(entries);
    return entry;
  }

  async update(id: string, patch: Partial<ClipEntry>): Promise<ClipEntry> {
    const entries = await this.read();
    const i = entries.findIndex((e) => e.id === id);
    if (i === -1) throw new Error(`clip not found: ${id}`);
    entries[i] = { ...entries[i], ...patch, id };
    await this.write(entries);
    return entries[i];
  }

  async remove(id: string): Promise<boolean> {
    const entries = await this.read();
    const next = entries.filter((e) => e.id !== id);
    if (next.length === entries.length) return false;
    await this.write(next);
    return true;
  }
}

export class MemoryClipStore implements ClipStore {
  private entries: ClipEntry[] = [];
  async list() { return [...this.entries]; }
  async add(e: ClipEntry) { this.entries.push(e); return e; }
  async update(id: string, patch: Partial<ClipEntry>) {
    const i = this.entries.findIndex((e) => e.id === id);
    if (i === -1) throw new Error(`clip not found: ${id}`);
    this.entries[i] = { ...this.entries[i], ...patch, id };
    return this.entries[i];
  }
  async remove(id: string) {
    const before = this.entries.length;
    this.entries = this.entries.filter((e) => e.id !== id);
    return this.entries.length !== before;
  }
}
