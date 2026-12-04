import { describe, it, expect } from "vitest";
import { validateWhy, suggestWhy, setWhy, autoWhy, MAX_WHY_LENGTH } from "./provenance.js";
import { createClip } from "./index.js";

const entry = () => createClip({ content: "hello world\nsecond line", sourceApp: "Firefox", why: "" });

describe("validateWhy", () => {
  it("trims and accepts valid notes", () => {
    expect(validateWhy("  keep this  ")).toBe("keep this");
    expect(validateWhy("")).toBe("");
  });
  it("rejects non-strings", () => {
    expect(() => validateWhy(42)).toThrow(TypeError);
    expect(() => validateWhy(null)).toThrow(TypeError);
  });
  it("rejects over-long notes", () => {
    expect(() => validateWhy("x".repeat(MAX_WHY_LENGTH + 1))).toThrow(RangeError);
    expect(validateWhy("x".repeat(MAX_WHY_LENGTH))).toHaveLength(MAX_WHY_LENGTH);
  });
});

describe("suggestWhy", () => {
  it("builds a one-line suggestion from source and content", () => {
    const s = suggestWhy(entry());
    expect(s).toContain("Firefox");
    expect(s).toContain("hello world");
  });
  it("truncates long first lines", () => {
    const s = suggestWhy({ content: "y".repeat(200), sourceApp: "app" });
    expect(s.length).toBeLessThanOrEqual(MAX_WHY_LENGTH);
  });
  it("handles unknown source", () => {
    expect(suggestWhy({ content: "x", sourceApp: "unknown" })).toContain("unknown app");
  });
});

describe("setWhy / autoWhy", () => {
  it("sets and trims the note", () => {
    const e = setWhy(entry(), "  why this  ");
    expect(e.why).toBe("why this");
  });
  it("auto-suggests a valid note", () => {
    const e = autoWhy(entry());
    expect(e.why.length).toBeGreaterThan(0);
    expect(e.why.length).toBeLessThanOrEqual(MAX_WHY_LENGTH);
  });
});
