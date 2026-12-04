# ClipWhy

> A local-first clipboard why-sheet that links every copied snippet to its source app, timestamp, and the reason it was copied, with one-click paste and export.

Task: ClipWhy: local-first clipboard why-sheet that links every copied snippet to source app, timestamp and why it was copied, with one-click paste/export; better than tendedero/ClipMap by adding provenance and a reason, later a browser extension #productivity #web #browser _(idea from Jarvis)_

## Why it is better than what exists
- SaneClip
- iPaste
- ClipVault-OfflineClipboardHistory
- windows-clipboard-history-manager
- paste
- tameo

## Features
- Local-only clipboard history with source-app attribution and timestamps
- One-line 'why' note per clip, auto-suggested from source context and editable
- Instant fuzzy search across content, source app, and why-notes
- One-click paste back and one-click export (JSON/Markdown/CSV) of the why-sheet
- Pinned snippets and password/sensitive-entry exclusion
- Keyboard-first UI (Ctrl/Cmd+K style) with plain-text paste
- Zero cloud telemetry; data stays in a local SQLite/JSON store
- Core logic as a framework-agnostic library so it can be wrapped as a browser extension or desktop plugin

## Stack
TypeScript + Node.js core library (clipboard capture, storage, search, export) with a local web UI (plain HTML/CSS/JS or Vite+React) and a SQLite/JSON local store; no paid services

## Becoming a plugin
Core logic lives in a separate `@clipwhy/core` package (capture, store, search, export, provenance) with no UI imports; the web app and a future browser extension both consume it, so the extension is a thin wrapper (content script + popup) around the same library

## Steps
- [x] 1. Scaffold the repo: TypeScript project with `core/` (library) and `web/` (UI) packages, package.json, tsconfig, and a test runner (vitest); run `npm test` to confirm the harness passes
- [x] 2. Implement the clipboard capture module: read clipboard text, detect source app/window, timestamp, and store entries in a local JSON/SQLite store; add unit tests for capture and storage
- [x] 3. Implement the provenance model: each entry carries source app, timestamp, and an editable 'why' note; add tests for note creation/update and validation
- [x] 4. Implement fuzzy search over content, source app, and why-notes; add tests with a fixture history
- [x] 5. Implement one-click paste-back and export (JSON/Markdown/CSV) of the why-sheet; add tests for export format and round-trip
- [x] 6. Add pinned snippets and sensitive-entry exclusion (skip password-manager-marked entries); add tests
- [x] 7. Build the local web UI: search box, history list with source/timestamp/why, one-click paste and export buttons; verify it runs with `npm run dev`
- [x] 8. Add keyboard-first navigation (search, arrow keys, Enter to paste) and plain-text paste; verify manually and via a smoke test
- [x] 9. Wire the core library as the single source of truth for the UI; verify the web app imports only `@clipwhy/core`
- [x] 10. Write the README: what ClipWhy does, how to run locally (`npm install && npm run dev`), how to export, and how to turn it into a browser extension (thin wrapper over `@clipwhy/core`)
- [ ] 11. Point @clipwhy/core main/types/exports at dist and exclude test files from the build
- [ ] 12. Align CORE_VERSION with core/package.json and root package.json
- [ ] 13. Fix the README export example and parseExport behavior for Markdown
- [ ] 14. Implement real source-app detection or clearly label the web stub and make the why-note editable at capture time
