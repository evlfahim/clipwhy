import { describe, it, expect } from "vitest";
import { CORE_VERSION, createClip } from "../core/src/index.ts";

describe("harness", () => {
  it("exposes core version", () => {
    expect(CORE_VERSION).toBe("0.2.0");
  });
  it("creates a clip with defaults", () => {
    const clip = createClip({ content: "hello", sourceApp: "test", why: "testing" });
    expect(clip.id).toBeTruthy();
    expect(clip.pinned).toBe(false);
    expect(clip.sensitive).toBe(false);
    expect(clip.timestamp).toBeTruthy();
  });
});
