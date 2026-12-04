import type { SourceDetector } from "@clipwhy/core";

/**
 * Web-app source detector.
 *
 * Browsers cannot report which OS app or tab copied the text, so this is a
 * clearly-labelled stub: it reports the web app itself ("browser") plus the
 * current page title as windowTitle. A desktop/extension wrapper can supply a
 * real detector (e.g. chrome.windows.getCurrent) without changing the UI.
 */
export class BrowserSourceDetector implements SourceDetector {
  async detect() {
    return {
      sourceApp: "browser",
      windowTitle: typeof document !== "undefined" ? document.title : undefined
    };
  }
}
