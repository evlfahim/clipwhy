import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { JsonClipStore, MemoryClipStore } from "./store.js";
import { createClip } from "./index.js";

const sample = () => createClip({ content: "a", sourceApp: "app", why: "test" });

describe("MemoryClipStore", () => {
  it("adds, lists, updates, removes", async () => {
    const s = new MemoryClipStore();
    const c = sample();
    await s.add(c);
    expect(await s.list()).toHaveLength(1);
    const u = await s.update(c.id, { why: "updated" });
    expect(u.why).toBe("updated");
    expect(await s.remove(c.id)).toBe(true);
    expect(await s.list()).toHaveLength(0);
    expect(await s.remove(c.id)).toBe(false);
  });

  it("throws on missing update", async () => {
    const s = new MemoryClipStore();
    await expect(s.update("nope", { why: "x" })).rejects.toThrow();
  });
});

describe("JsonClipStore", () => {
  let dir: string;
  beforeEach(async () => { dir = await mkdtemp(join(tmpdir(), "clipwhy-")); });
  afterEach(async () => { await rm(dir, { recursive: true, force: true }); });

  it("persists across instances", async () => {
    const file = join(dir, "clips.json");
    const s1 = new JsonClipStore(file);
    const c = sample();
    await s1.add(c);
    const s2 = new JsonClipStore(file);
    const list = await s2.list();
    expect(list).toHaveLength(1);
    expect(list[0].content).toBe("a");
  });

  it("returns empty list when file missing", async () => {
    const s = new JsonClipStore(join(dir, "nope.json"));
    expect(await s.list()).toEqual([]);
  });

  it("updates and removes", async () => {
    const s = new JsonClipStore(join(dir, "c.json"));
    const c = sample();
    await s.add(c);
    await s.update(c.id, { pinned: true });
    expect((await s.list())[0].pinned).toBe(true);
    await s.remove(c.id);
    expect(await s.list()).toHaveLength(0);
  });
});
