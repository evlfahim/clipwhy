import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { CORE_VERSION, createClip } from "../core/src/index.ts";

const here = dirname(fileURLToPath(import.meta.url));
const corePkg = JSON.parse(readFileSync(join(here, "../core/package.json"), "utf8"));
const rootPkg = JSON.parse(readFileSync(join(here, "../package.json"), "utf8"));

describe("harness", () => {
  it("exposes core version matching package.json files", () => {
    expect(CORE_VERSION).toBe(corePkg.version);
    expect(corePkg.version).toBe(rootPkg.version);
  });
  it("creates a clip with defaults", () => {
    const clip = createClip({ content: "hello", sourceApp: "test", why: "testing" });
    expect(clip.id).toBeTruthy();
    expect(clip.pinned).toBe(false);
    expect(clip.sensitive).toBe(false);
    expect(clip.timestamp).toBeTruthy();
  });
});
