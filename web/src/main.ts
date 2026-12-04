import {
  captureClip, searchClips, exportWhySheet, sortPinnedFirst, togglePin,
  filterSensitive, setWhy, validateWhy, pasteText,
  type ClipEntry, type ExportFormat, suggestWhy
} from "@clipwhy/core";
import { LocalStorageClipStore } from "./store";
import { BrowserSourceDetector } from "./source";

const store = new LocalStorageClipStore();
const app = document.getElementById("app")!;

let query = "";
let showSensitive = false;
let selectedIndex = 0;
let currentClips: ClipEntry[] = [];

const fmtTime = (iso: string) => {
  const d = new Date(iso);
  return isNaN(d.getTime()) ? iso : d.toLocaleString();
};

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
}

async function getClips(): Promise<ClipEntry[]> {
  let clips = await store.list();
  if (!showSensitive) clips = filterSensitive(clips);
  const results = searchClips(clips, query, 100);
  return sortPinnedFirst(results.map(r => r.entry));
}

function render() {
  app.innerHTML = `
    <header>
      <h1>ClipWhy</h1>
      <p class="tagline">Local-first clipboard why-sheet</p>
      <div class="actions">
        <button id="capture" class="primary">+ Capture clipboard</button>
        <button id="export-json">Export JSON</button>
        <button id="export-md">Export Markdown</button>
        <button id="export-csv">Export CSV</button>
        <label class="sens"><input type="checkbox" id="show-sens" ${showSensitive ? "checked" : ""}/> show sensitive</label>
      </div>
      <input id="search" type="search" placeholder="Search content, app, why… (Ctrl+K)" value="${escapeHtml(query)}" autocomplete="off" />
      <div id="status" class="status"></div>
    </header>
    <ul id="list" class="list" role="listbox" aria-label="Clip history"></ul>
    <footer><span id="count"></span></footer>
  `;
  bind();
  refresh();
}

function setStatus(msg: string) {
  const el = document.getElementById("status");
  if (el) { el.textContent = msg; setTimeout(() => { if (el.textContent === msg) el.textContent = ""; }, 2500); }
}

async function refresh() {
  currentClips = await getClips();
  if (selectedIndex >= currentClips.length) selectedIndex = Math.max(0, currentClips.length - 1);
  const list = document.getElementById("list")!;
  list.innerHTML = currentClips.map((c, i) => `
    <li class="clip ${i === selectedIndex ? "selected" : ""} ${c.sensitive ? "sensitive" : ""}" data-id="${c.id}" role="option" aria-selected="${i === selectedIndex}">
      <div class="meta">
        <span class="app">${escapeHtml(c.sourceApp)}${c.sourceApp === "browser" ? ' <span class="stub" title="Web stub: browsers cannot report the OS source app">(stub)</span>' : ""}</span>
        <span class="time">${escapeHtml(fmtTime(c.timestamp))}</span>
        ${c.pinned ? '<span class="pin">📌</span>' : ""}
        ${c.sensitive ? '<span class="badge">sensitive</span>' : ""}
      </div>
      <div class="content">${escapeHtml(c.content)}</div>
      <div class="why"><span class="why-label">why:</span> <span class="why-text">${escapeHtml(c.why)}</span></div>
      <div class="row-actions">
        <button data-act="paste" data-id="${c.id}">Paste</button>
        <button data-act="pin" data-id="${c.id}">${c.pinned ? "Unpin" : "Pin"}</button>
        <button data-act="why" data-id="${c.id}">Edit why</button>
        <button data-act="del" data-id="${c.id}">Delete</button>
      </div>
    </li>
  `).join("") || `<li class="empty">No clips yet — click “+ Capture clipboard”.</li>`;
  const count = document.getElementById("count");
  if (count) count.textContent = `${currentClips.length} clip${currentClips.length === 1 ? "" : "s"}`;
  const sel = list.querySelector<HTMLElement>(`.clip[data-id="${currentClips[selectedIndex]?.id}"]`);
  sel?.scrollIntoView({ block: "nearest" });
  list.querySelectorAll<HTMLElement>(".clip").forEach(li => {
    li.addEventListener("click", () => { selectedIndex = currentClips.findIndex(c => c.id === li.dataset.id); refresh(); });
  });
  list.querySelectorAll<HTMLButtonElement>("button[data-act]").forEach(btn => {
    btn.addEventListener("click", async (e) => {
      e.stopPropagation();
      await handleAction(btn.dataset.act!, btn.dataset.id!);
    });
  });
}

async function pasteEntry(entry: ClipEntry) {
  // Plain-text paste only — never rich/HTML.
  await navigator.clipboard.writeText(pasteText(entry));
  setStatus("Copied to clipboard (plain text)");
}

async function handleAction(act: string, id: string) {
  const clips = await store.list();
  const entry = clips.find(c => c.id === id);
  if (!entry) return;
  if (act === "paste") {
    await pasteEntry(entry);
  } else if (act === "pin") {
    await togglePin(store, id);
  } else if (act === "del") {
    await store.remove(id);
    selectedIndex = Math.max(0, selectedIndex - 1);
  } else if (act === "why") {
    const next = prompt("Why was this copied?", entry.why);
    if (next !== null) {
      try { await store.update(id, { why: validateWhy(next) }); }
      catch (err: any) { setStatus(err.message); return; }
    }
  }
  refresh();
}

function moveSelection(delta: number) {
  if (currentClips.length === 0) return;
  selectedIndex = Math.min(currentClips.length - 1, Math.max(0, selectedIndex + delta));
  refresh();
}

function focusSearch() {
  const search = document.getElementById("search") as HTMLInputElement | null;
  if (search) { search.focus(); search.select(); }
}

function bind() {
  const search = document.getElementById("search") as HTMLInputElement;
  search.addEventListener("input", () => { query = search.value; selectedIndex = 0; refresh(); });
  document.getElementById("show-sens")!.addEventListener("change", (e) => {
    showSensitive = (e.target as HTMLInputElement).checked; refresh();
  });
  document.getElementById("capture")!.addEventListener("click", async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (!text.trim()) { setStatus("Clipboard is empty"); return; }
      const suggested = suggestWhy({ content: text, sourceApp: "browser" });
      const why = prompt("Why was this copied? (editable)", suggested);
      if (why === null) { setStatus("Capture cancelled"); return; }
      let clip;
      try {
        clip = await captureClip({
          reader: { readText: async () => text },
          detector: new BrowserSourceDetector(),
          why: validateWhy(why)
        });
      } catch (err: any) { setStatus(err.message); return; }
      if (!clip) { setStatus("Clipboard is empty"); return; }
      await store.add(clip);
      setStatus("Captured");
      refresh();
    } catch (err: any) { setStatus("Capture failed: " + (err?.message ?? err)); }
  });
  const doExport = async (fmt: ExportFormat) => {
    const clips = await getClips();
    const text = exportWhySheet(clips, fmt);
    const blob = new Blob([text], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `clipwhy-why-sheet.${fmt === "markdown" ? "md" : fmt}`; a.click();
    URL.revokeObjectURL(url);
    setStatus(`Exported ${fmt.toUpperCase()}`);
  };
  document.getElementById("export-json")!.addEventListener("click", () => doExport("json"));
  document.getElementById("export-md")!.addEventListener("click", () => doExport("markdown"));
  document.getElementById("export-csv")!.addEventListener("click", () => doExport("csv"));

  document.addEventListener("keydown", (e) => {
    const target = e.target as HTMLElement;
    const inSearch = target === search;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); focusSearch(); return; }
    if (e.key === "/" && !inSearch && target.tagName !== "INPUT" && target.tagName !== "TEXTAREA") { e.preventDefault(); focusSearch(); return; }
    if (e.key === "Escape") { (document.activeElement as HTMLElement)?.blur?.(); return; }
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      moveSelection(e.key === "ArrowDown" ? 1 : -1);
      return;
    }
    if (e.key === "Enter") {
      e.preventDefault();
      const entry = currentClips[selectedIndex];
      if (entry) pasteEntry(entry);
      return;
    }
    if (e.key === " " && !inSearch && target.tagName !== "BUTTON" && target.tagName !== "INPUT") {
      e.preventDefault();
      const entry = currentClips[selectedIndex];
      if (entry) handleAction("pin", entry.id);
      return;
    }
  });
}

render();
