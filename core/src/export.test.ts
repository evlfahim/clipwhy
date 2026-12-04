import { describe, it, expect } from "vitest";
import { exportJSON, parseJSON, exportCSV, parseCSV, exportMarkdown, parseMarkdown, exportWhySheet, parseExport, pasteText } from "./export.js";
import { createClip } from "./index.js";

const fixture = [
  createClip({ id: "a", content: "hello world", sourceApp: "Chrome", timestamp: "2026-12-05T00:00:00.000Z", why: "saved link" }),
  createClip({ id: "b", content: "line1\nline2, with comma", sourceApp: "Terminal", timestamp: "2026-12-05T00:01:00.000Z", why: "note with \"quotes\"", pinned: true })
];

describe("export", () => {
  it("JSON round-trips", () => {
    const raw = exportJSON(fixture);
    const back = parseJSON(raw);
    expect(back).toEqual(fixture);
  });

  it("CSV round-trips", () => {
    const raw = exportCSV(fixture);
    const back = parseCSV(raw);
    expect(back).toEqual(fixture);
  });

  it("CSV escapes commas/quotes/newlines", () => {
    const raw = exportCSV(fixture);
    expect(raw).toContain('"line1\nline2, with comma"');
    expect(raw).toContain('"note with ""quotes"""');
  });

  it("Markdown contains header and rows", () => {
    const md = exportMarkdown(fixture);
    expect(md).toContain("# ClipWhy");
    expect(md).toContain("| Source |");
    expect(md).toContain("Chrome");
    expect(md).toContain("saved link");
  });

  it("exportWhySheet dispatches", () => {
    expect(exportWhySheet(fixture, "json")).toBe(exportJSON(fixture));
    expect(exportWhySheet(fixture, "csv")).toBe(exportCSV(fixture));
    expect(exportWhySheet(fixture, "markdown")).toBe(exportMarkdown(fixture));
  });

  it("parseExport dispatches", () => {
    expect(parseExport(exportJSON(fixture), "json")).toEqual(fixture);
    expect(parseExport(exportCSV(fixture), "csv")).toEqual(fixture);
  });

  it("Markdown round-trips content/source/timestamp/why", () => {
    const md = exportMarkdown(fixture);
    const back = parseMarkdown(md);
    expect(back).toHaveLength(2);
    expect(back[0].sourceApp).toBe("Chrome");
    expect(back[0].timestamp).toBe("2026-12-05T00:00:00.000Z");
    expect(back[0].why).toBe("saved link");
    expect(back[0].content).toBe("hello world");
    expect(back[1].content).toBe("line1\nline2, with comma");
    expect(back[1].why).toBe('note with "quotes"');
    expect(parseExport(md, "markdown")).toEqual(back);
  });

  it("pasteText returns content", () => {
    expect(pasteText(fixture[0])).toBe("hello world");
  });

  it("empty history exports cleanly", () => {
    expect(parseJSON(exportJSON([]))).toEqual([]);
    expect(parseCSV(exportCSV([]))).toEqual([]);
    expect(exportMarkdown([])).toContain("No clips");
  });
});
