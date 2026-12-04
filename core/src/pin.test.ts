import { describe, it, expect } from "vitest";
import { createClip } from "./index.js";
import { isPasswordManagerApp, isSensitiveEntry, filterSensitive, sortPinnedFirst, togglePin, setPinned } from "./pin.js";
import { captureClip, StubClipboardReader, StubSourceDetector } from "./capture.js";
import { MemoryClipStore } from "./store.js";

describe("password-manager detection", () => {
  it("detects known password managers", () => {
    expect(isPasswordManagerApp("1Password")).toBe(true);
    expect(isPasswordManagerApp("Bitwarden")).toBe(true);
    expect(isPasswordManagerApp("LastPass")).toBe(true);
    expect(isPasswordManagerApp("Google Chrome")).toBe(false);
  });

  it("captureClip auto-marks password-manager entries sensitive", async () => {
    const clip = await captureClip({
      reader: new StubClipboardReader("hunter2"),
      detector: new StubSourceDetector("1Password")
    });
    expect(clip?.sensitive).toBe(true);
  });

  it("captureClip respects explicit sensitive flag", async () => {
    const clip = await captureClip({
      reader: new StubClipboardReader("x"),
      detector: new StubSourceDetector("1Password"),
      sensitive: false
    });
    expect(clip?.sensitive).toBe(false);
  });
});

describe("sensitive filtering", () => {
  it("filters sensitive entries", () => {
    const entries = [
      createClip({ content: "a", sourceApp: "Chrome", why: "" }),
      createClip({ content: "b", sourceApp: "1Password", why: "" }),
      createClip({ content: "c", sourceApp: "Notes", why: "", sensitive: true })
    ];
    const visible = filterSensitive(entries);
    expect(visible.map((e) => e.content)).toEqual(["a"]);
  });

  it("isSensitiveEntry combines flag and app", () => {
    expect(isSensitiveEntry({ sensitive: false, sourceApp: "Bitwarden" })).toBe(true);
    expect(isSensitiveEntry({ sensitive: true, sourceApp: "Notes" })).toBe(true);
    expect(isSensitiveEntry({ sensitive: false, sourceApp: "Notes" })).toBe(false);
  });
});

describe("pinning", () => {
  it("sorts pinned first, then newest", () => {
    const entries = [
      createClip({ content: "old", sourceApp: "a", why: "", timestamp: "2026-01-01T00:00:00Z" }),
      createClip({ content: "pinned-old", sourceApp: "a", why: "", timestamp: "2026-01-01T00:00:00Z", pinned: true }),
      createClip({ content: "new", sourceApp: "a", why: "", timestamp: "2026-06-01T00:00:00Z" })
    ];
    const sorted = sortPinnedFirst(entries);
    expect(sorted[0].content).toBe("pinned-old");
    expect(sorted[1].content).toBe("new");
  });

  it("togglePin flips pinned state", async () => {
    const store = new MemoryClipStore();
    const e = await store.add(createClip({ content: "x", sourceApp: "a", why: "" }));
    const p1 = await togglePin(store, e.id);
    expect(p1.pinned).toBe(true);
    const p2 = await togglePin(store, e.id);
    expect(p2.pinned).toBe(false);
  });

  it("setPinned sets explicit state", async () => {
    const store = new MemoryClipStore();
    const e = await store.add(createClip({ content: "x", sourceApp: "a", why: "" }));
    const p = await setPinned(store, e.id, true);
    expect(p.pinned).toBe(true);
  });
});
