# ClipWhy

Local-first clipboard **why-sheet**: every copied snippet is linked to its source app, timestamp, and the reason it was copied — with one-click paste and export. No cloud, no telemetry; data stays in your browser's local storage.

## What it does

- Captures clipboard text and records **source app**, **timestamp**, and an editable **why** note per clip. The web app's source-app detector is a clearly-labelled stub (browsers cannot report the OS source app); it reports `browser` and shows a `(stub)` badge. A desktop/extension wrapper can supply a real `SourceDetector`. The why-note is editable at capture time via a prompt, and later via "Edit why".
- **Fuzzy search** across content, source app, and why-notes.
- **One-click paste** back (plain text) and **one-click export** (JSON / Markdown / CSV) of the why-sheet.
- **Pinned snippets** and **sensitive-entry exclusion** (password-manager-marked entries are auto-flagged and hidden by default).
- **Keyboard-first UI**: `Ctrl/Cmd+K` or `/` to focus search, arrow keys to move, `Enter` to paste, `Space` to pin, `Escape` to blur.
- Core logic lives in a framework-agnostic `@clipwhy/core` library with no UI imports — the web app and a future browser extension both consume it.

## Run locally

```bash
npm install
npm run dev
```

Then open the printed local URL (default `http://localhost:5173`).

Other scripts:

```bash
npm test          # vitest suite (core + web smoke tests)
npm run typecheck # tsc --noEmit for core and web
npm run build     # build @clipwhy/core
```

## How to export

In the UI, click **Export JSON**, **Export Markdown**, or **Export CSV** — the file downloads immediately.

- **JSON**: full round-trip-safe array of clip entries (`id`, `content`, `sourceApp`, `timestamp`, `why`, `pinned`, `sensitive`).
- **Markdown**: a `# ClipWhy — Why-Sheet` table (source, timestamp, why, content). Round-trips via `parseExport(md, "markdown")` (content/source/timestamp/why; `id`, `pinned`, `sensitive` are not preserved).
- **CSV**: RFC-4180-ish quoting, one row per clip.

From the library:

```ts
import { exportWhySheet, parseExport } from "@clipwhy/core";

const md = exportWhySheet(clips, "markdown");
const clips2 = parseExport(md, "markdown"); // round-trip (id/pinned/sensitive not preserved)
```

## Architecture

```
core/   @clipwhy/core — capture, store, provenance, search, export, pin (no UI imports)
web/    @clipwhy/web  — local web UI (plain HTML/CSS/TS, esbuild bundle, static server)
```

The web app imports only `@clipwhy/core` (plus its local `./store` adapter); the core library is the single source of truth.

## Turning it into a browser extension

The extension is a **thin wrapper over `@clipwhy/core`**:

1. Add a `extension/` folder with a `manifest.json` (Manifest V3), a content script, and a popup.
2. Bundle `@clipwhy/core` into the extension (e.g. with esbuild) — it has no Node/DOM dependencies beyond `crypto.randomUUID`, which is available in extension contexts.
3. The content script/popup reads the clipboard (`navigator.clipboard.readText()`), calls `captureClip`, and renders the same list/search/export UI (or a minimal popup variant).
4. Persist with a `ClipStore` implementation backed by `chrome.storage.local` instead of `localStorage`.

No core changes are needed — the library is framework-agnostic by design.

## Data & privacy

- All data stays local (browser `localStorage` in the web app; `chrome.storage.local` in an extension).
- Sensitive entries (e.g. from password managers) are flagged and hidden by default; toggle "show sensitive" to reveal.
