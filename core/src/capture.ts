import { createClip, type ClipEntry } from "./index.js";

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
  return createClip({
    content: text,
    sourceApp,
    timestamp: now.toISOString(),
    why: opts.why ?? "",
    sensitive: opts.sensitive ?? false
  });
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
