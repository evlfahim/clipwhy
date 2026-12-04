import { describe, it, expect } from "vitest";
import { captureClip, StubClipboardReader, StubSourceDetector } from "./capture.js";

describe("captureClip", () => {
  it("captures text with source app and timestamp", async () => {
    const reader = new StubClipboardReader("hello world");
    const detector = new StubSourceDetector("Firefox", "Example");
    const now = new Date("2026-12-05T00:00:00Z");
    const clip = await captureClip({ reader, detector, now: () => now });
    expect(clip).not.toBeNull();
    expect(clip!.content).toBe("hello world");
    expect(clip!.sourceApp).toBe("Firefox");
    expect(clip!.timestamp).toBe(now.toISOString());
    expect(clip!.pinned).toBe(false);
    expect(clip!.sensitive).toBe(false);
  });

  it("returns null for empty/whitespace clipboard", async () => {
    const clip = await captureClip({ reader: new StubClipboardReader("   ") });
    expect(clip).toBeNull();
  });

  it("falls back to unknown source when detector throws", async () => {
    const clip = await captureClip({
      reader: new StubClipboardReader("x"),
      detector: { detect: async () => { throw new Error("nope"); } }
    });
    expect(clip!.sourceApp).toBe("unknown");
  });

  it("marks sensitive entries", async () => {
    const clip = await captureClip({ reader: new StubClipboardReader("secret"), sensitive: true });
    expect(clip!.sensitive).toBe(true);
  });
});
