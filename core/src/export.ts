import type { ClipEntry } from "./index.js";

export type ExportFormat = "json" | "markdown" | "csv";

export function exportJSON(entries: ClipEntry[]): string {
  return JSON.stringify(entries, null, 2);
}

export function parseJSON(raw: string): ClipEntry[] {
  const data = JSON.parse(raw);
  if (!Array.isArray(data)) throw new Error("JSON export must be an array of clips");
  return data.map((d: any) => ({
    id: String(d.id ?? ""),
    content: String(d.content ?? ""),
    sourceApp: String(d.sourceApp ?? "unknown"),
    timestamp: String(d.timestamp ?? ""),
    why: String(d.why ?? ""),
    pinned: Boolean(d.pinned),
    sensitive: Boolean(d.sensitive)
  }));
}

function mdEscape(s: string): string {
  return s.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/\|/g, "\\|");
}

function mdUnescape(s: string): string {
  return s.replace(/\\(.)/g, (_m, c) => (c === "n" ? "\n" : c === "|" ? "|" : c === "\\" ? "\\" : "\\" + c));
}

export function exportMarkdown(entries: ClipEntry[]): string {
  const lines: string[] = ["# ClipWhy — Why-Sheet", ""];
  if (entries.length === 0) {
    lines.push("_No clips yet._");
    return lines.join("\n");
  }
  lines.push("| # | Source | Timestamp | Why | Content |");
  lines.push("|---|--------|-----------|-----|---------|");
  entries.forEach((e, i) => {
    lines.push(`| ${i + 1} | ${mdEscape(e.sourceApp)} | ${mdEscape(e.timestamp)} | ${mdEscape(e.why)} | ${mdEscape(e.content)} |`);
  });
  return lines.join("\n");
}

function csvCell(s: string): string {
  if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

export function exportCSV(entries: ClipEntry[]): string {
  const header = ["id", "sourceApp", "timestamp", "why", "pinned", "sensitive", "content"];
  const rows = entries.map((e) => [
    e.id, e.sourceApp, e.timestamp, e.why,
    e.pinned ? "true" : "false",
    e.sensitive ? "true" : "false",
    e.content
  ].map(csvCell).join(","));
  return [header.join(","), ...rows].join("\r\n") + "\r\n";
}

export function parseCSV(raw: string): ClipEntry[] {
  const rows = parseCSVRows(raw);
  if (rows.length === 0) return [];
  const header = rows[0];
  const idx = (name: string) => header.indexOf(name);
  return rows.slice(1).filter((r) => r.some((c) => c !== "")).map((r) => ({
    id: r[idx("id")] ?? "",
    sourceApp: r[idx("sourceApp")] ?? "unknown",
    timestamp: r[idx("timestamp")] ?? "",
    why: r[idx("why")] ?? "",
    pinned: (r[idx("pinned")] ?? "false").toLowerCase() === "true",
    sensitive: (r[idx("sensitive")] ?? "false").toLowerCase() === "true",
    content: r[idx("content")] ?? ""
  }));
}

function parseCSVRows(raw: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  for (let i = 0; i < raw.length; i++) {
    const c = raw[i];
    if (inQuotes) {
      if (c === '"') {
        if (raw[i + 1] === '"') { field += '"'; i++; }
        else inQuotes = false;
      } else field += c;
    } else if (c === '"') inQuotes = true;
    else if (c === ",") { row.push(field); field = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && raw[i + 1] === "\n") i++;
      row.push(field); field = "";
      rows.push(row); row = [];
    } else field += c;
  }
  if (field !== "" || row.length > 0) { row.push(field); rows.push(row); }
  return rows;
}

export function exportWhySheet(entries: ClipEntry[], format: ExportFormat): string {
  switch (format) {
    case "json": return exportJSON(entries);
    case "markdown": return exportMarkdown(entries);
    case "csv": return exportCSV(entries);
  }
}

export function parseMarkdown(raw: string): ClipEntry[] {
  const rows = raw.split(/\r?\n/).filter((l) => l.trim().startsWith("|"));
  const data = rows.filter((l) => !/^\|\s*#/.test(l.trim()) && !/^\|[\s:|-]+\|$/.test(l.trim()));
  return data.map((l) => {
    const cells = splitMdRow(l);
    return {
      id: "",
      content: mdUnescape(cells[4] ?? ""),
      sourceApp: mdUnescape(cells[1] ?? "unknown"),
      timestamp: mdUnescape(cells[2] ?? ""),
      why: mdUnescape(cells[3] ?? ""),
      pinned: false,
      sensitive: false
    };
  });
}

function splitMdRow(line: string): string[] {
  const cells: string[] = [];
  let cur = "";
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === "\\" && i + 1 < line.length) { cur += c + line[i + 1]; i++; continue; }
    if (c === "|") { cells.push(cur); cur = ""; continue; }
    cur += c;
  }
  cells.push(cur);
  // drop leading/trailing empty cells from the outer pipes
  if (cells.length > 0 && cells[0].trim() === "") cells.shift();
  if (cells.length > 0 && cells[cells.length - 1].trim() === "") cells.pop();
  return cells.map((c) => c.trim());
}

export function parseExport(raw: string, format: ExportFormat): ClipEntry[] {
  switch (format) {
    case "json": return parseJSON(raw);
    case "csv": return parseCSV(raw);
    case "markdown": return parseMarkdown(raw);
  }
}

export function pasteText(entry: ClipEntry): string {
  return entry.content;
}
