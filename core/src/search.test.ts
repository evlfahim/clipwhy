import { describe, it, expect } from "vitest";
import { searchClips } from "./search.js";
import { createClip } from "./index.js";

const fixture = [
  createClip({ id: "1", content: "npm install typescript", sourceApp: "Terminal", why: "Copied from Terminal: npm install typescript" }),
  createClip({ id: "2", content: "https://example.com/docs", sourceApp: "Browser", why: "Copied from Browser: https://example.com/docs" }),
  createClip({ id: "3", content: "password: hunter2", sourceApp: "Password Manager", why: "Copied from Password Manager: password: hunter2", sensitive: true }),
  createClip({ id: "4", content: "TODO: write release notes", sourceApp: "Notes", why: "Copied from Notes: TODO: write release notes" })
];

describe("searchClips", () => {
  it("returns all entries for empty query", () => {
    expect(searchClips(fixture, "")).toHaveLength(4);
  });
  it("matches content substring", () => {
    const r = searchClips(fixture, "typescript");
    expect(r[0].entry.id).toBe("1");
  });
  it("matches source app", () => {
    const r = searchClips(fixture, "browser");
    expect(r.some((x) => x.entry.id === "2")).toBe(true);
  });
  it("matches why note", () => {
    const r = searchClips(fixture, "release notes");
    expect(r[0].entry.id).toBe("4");
  });
  it("fuzzy matches subsequence", () => {
    const r = searchClips(fixture, "npmnt");
    expect(r.some((x) => x.entry.id === "1")).toBe(true);
  });
  it("returns empty for no match", () => {
    expect(searchClips(fixture, "zzzzzz")).toHaveLength(0);
  });
  it("respects limit", () => {
    expect(searchClips(fixture, "a", 2).length).toBeLessThanOrEqual(2);
  });
});
