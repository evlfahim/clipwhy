# Changelog

## 0.1.0

Initial release.

- Local-only clipboard history with source-app attribution and timestamps
- Editable one-line "why" note per clip (auto-suggested from source context, editable at capture time and later)
- Fuzzy search across content, source app, and why-notes
- One-click paste back (plain text) and one-click export (JSON / Markdown / CSV) of the why-sheet
- Pinned snippets and sensitive-entry exclusion (password-manager-marked entries auto-flagged and hidden by default)
- Keyboard-first UI (Ctrl/Cmd+K, arrow keys, Enter to paste, Space to pin, Escape to blur)
- Framework-agnostic `@clipwhy/core` library (capture, store, provenance, search, export, pin) with no UI imports
- Local web UI (`@clipwhy/web`) consuming `@clipwhy/core`
- Zero cloud telemetry; data stays in a local store
