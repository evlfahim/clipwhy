import { createClip, type ClipEntry } from "./index.js";
import { suggestWhy } from "./provenance.js";
import { isPasswordManagerApp } from "./pin.js";

export interface ClipboardReader {
  readText(): Promise<string>;
}

export interface SourceDetector {
  detect(): Promise<{ sourceApp: string; windowTitle?: string }>;
}

export interface CaptureOptions {
  reader: ClipboardReader;
  detector?: SourceDetector;
  now?: () => Date;
  why?: string;
  sensitive?: boolean;
}

export async function captureClip(opts: CaptureOptions): Promise<ClipEntry | null> {
  const text = (await opts.reader.readText()) ?? "";
  if (!text.trim()) return null;
  const now = (opts.now ?? (() => new Date()))();
  let sourceApp = "unknown";
  if (opts.detector) {
    try {
      const d = await opts.detector.detect();
      sourceApp = d.sourceApp || "unknown";
    } catch { /* keep unknown */ }
  }
  const sensitive = opts.sensitive ?? isPasswordManagerApp(sourceApp);
  const base = { content: text, sourceApp, timestamp: now.toISOString(), sensitive };
  const why = opts.why ?? suggestWhy({ content: text, sourceApp });
  return createClip({ ...base, why });
}

export class StubClipboardReader implements ClipboardReader {
  constructor(private text: string) {}
  async readText() { return this.text; }
  set(t: string) { this.text = t; }
}

export class StubSourceDetector implements SourceDetector {
  constructor(private app: string, private title?: string) {}
  async detect() { return { sourceApp: this.app, windowTitle: this.title }; }
}
