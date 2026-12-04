import { CORE_VERSION } from "@clipwhy/core";

const root = document.getElementById("app");
if (root) {
  root.textContent = `ClipWhy web (core v${CORE_VERSION})`;
}
