import { build } from "esbuild";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = dirname(fileURLToPath(import.meta.url));
const stub = {
  name: "node-stubs",
  setup(b) {
    b.onResolve({ filter: /^node:/ }, a => ({ path: a.path, namespace: "stub" }));
    b.onLoad({ filter: /.*/, namespace: "stub" }, a => {
      if (a.path === "node:fs/promises") return { contents: "export const readFile = async () => { throw new Error('node-only'); }; export const writeFile = async () => {}; export const mkdir = async () => {};", loader: "js" };
      if (a.path === "node:path") return { contents: "export const dirname = (p) => p.split('/').slice(0, -1).join('/');", loader: "js" };
      return { contents: "export default {};", loader: "js" };
    });
  }
};

await build({
  entryPoints: [join(root, "src/main.ts")],
  bundle: true,
  format: "esm",
  outfile: join(root, "dist/main.js"),
  plugins: [stub],
  logLevel: "info"
});
