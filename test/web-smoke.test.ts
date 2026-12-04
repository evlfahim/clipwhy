import { describe, it, expect, beforeAll } from "vitest";
import { build } from "esbuild";
import { JSDOM } from "jsdom";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

let bundle: string;
beforeAll(async () => {
  const res = await build({
    entryPoints: [join(root, "web/src/main.ts")],
    bundle: true, format: "esm", write: false, logLevel: "silent",
    plugins: [{
      name: "stub",
      setup(b) {
        b.onResolve({ filter: /^node:/ }, a => ({ path: a.path, namespace: "stub" }));
        b.onLoad({ filter: /.*/, namespace: "stub" }, a => {
          if (a.path === "node:fs/promises") return { contents: "export const readFile = async () => { throw new Error('node-only'); }; export const writeFile = async () => {}; export const mkdir = async () => {};", loader: "js" };
          if (a.path === "node:path") return { contents: "export const dirname = (p) => p.split('/').slice(0, -1).join('/');", loader: "js" };
          return { contents: "export default {};", loader: "js" };
        });
      }
    }]
  });
  bundle = res.outputFiles[0].text;
});

function makeDom() {
  const html = readFileSync(join(root, "web/index.html"), "utf8");
  const dom = new JSDOM(html, { url: "http://localhost/", runScripts: "outside-only", pretendToBeVisual: true });
  const { window } = dom;
  const clipboardWrites: string[] = [];
  Object.defineProperty(window.navigator, "clipboard", {
    value: {
      writeText: async (t: string) => { clipboardWrites.push(t); },
      readText: async () => ""
    },
    configurable: true
  });
  window.URL.createObjectURL = () => "blob:x";
  window.URL.revokeObjectURL = () => {};
  window.HTMLElement.prototype.scrollIntoView = () => {};
  return { dom, window, clipboardWrites };
}

async function flush(window: any) {
  for (let i = 0; i < 20; i++) await new Promise(r => setTimeout(r, 0));
}

describe("web smoke: keyboard-first navigation + plain-text paste", () => {
  it("renders, captures via store, arrows move selection, Enter pastes plain text", async () => {
    const { window, clipboardWrites } = makeDom();
    // Seed localStorage with two clips before the app boots
    const seed = [
      { id: "a", content: "hello world", sourceApp: "Notes", timestamp: new Date().toISOString(), why: "test note", pinned: false, sensitive: false },
      { id: "b", content: "second snippet", sourceApp: "Browser", timestamp: new Date().toISOString(), why: "another", pinned: false, sensitive: false }
    ];
    window.localStorage.setItem("clipwhy.clips", JSON.stringify(seed));
    window.eval(bundle);
    await flush(window);

    const list = window.document.getElementById("list")!;
    expect(list.querySelectorAll(".clip").length).toBe(2);

    // ArrowDown moves selection
    window.document.dispatchEvent(new window.KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    await flush(window);
    const selected = () => window.document.querySelector(".clip.selected");
    expect(selected()?.getAttribute("data-id")).toBe("b");

    // Enter pastes the selected clip as plain text
    window.document.dispatchEvent(new window.KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    await flush(window);
    expect(clipboardWrites).toEqual(["second snippet"]);

    // ArrowUp back to first
    window.document.dispatchEvent(new window.KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true }));
    await flush(window);
    expect(selected()?.getAttribute("data-id")).toBe("a");

    // Ctrl+K focuses search
    window.document.dispatchEvent(new window.KeyboardEvent("keydown", { key: "k", ctrlKey: true, bubbles: true }));
    await flush(window);
    expect(window.document.activeElement?.id).toBe("search");
  });

  it("search filters the list", async () => {
    const { window } = makeDom();
    const seed = [
      { id: "a", content: "alpha", sourceApp: "Notes", timestamp: new Date().toISOString(), why: "x", pinned: false, sensitive: false },
      { id: "b", content: "beta", sourceApp: "Browser", timestamp: new Date().toISOString(), why: "y", pinned: false, sensitive: false }
    ];
    window.localStorage.setItem("clipwhy.clips", JSON.stringify(seed));
    window.eval(bundle);
    await flush(window);
    const search = window.document.getElementById("search") as any;
    search.value = "alpha";
    search.dispatchEvent(new window.Event("input", { bubbles: true }));
    await flush(window);
    const clips = window.document.querySelectorAll(".clip");
    expect(clips.length).toBe(1);
    expect(clips[0].getAttribute("data-id")).toBe("a");
  });
});
