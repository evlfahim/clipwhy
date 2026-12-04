import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const webSrc = join(__dirname, "..", "web", "src");

function importsIn(file: string): string[] {
  const src = readFileSync(file, "utf8");
  const re = /import[\s\S]*?from\s+["']([^"']+)["']/g;
  const out: string[] = [];
  let m;
  while ((m = re.exec(src))) out.push(m[1]);
  return out;
}

describe("web app imports only @clipwhy/core", () => {
  it("every import in web/src is @clipwhy/core or relative", () => {
    const files = readdirSync(webSrc).filter(f => f.endsWith(".ts"));
    expect(files.length).toBeGreaterThan(0);
    for (const f of files) {
      const imports = importsIn(join(webSrc, f));
      for (const imp of imports) {
        expect(imp === "@clipwhy/core" || imp.startsWith("./") || imp.startsWith("../"), `${f} imports ${imp}`).toBe(true);
      }
    }
  });

  it("web/src/main.ts imports from @clipwhy/core", () => {
    const imports = importsIn(join(webSrc, "main.ts"));
    expect(imports).toContain("@clipwhy/core");
  });

  it("web/package.json depends on @clipwhy/core", () => {
    const pkg = JSON.parse(readFileSync(join(__dirname, "..", "web", "package.json"), "utf8"));
    expect(pkg.dependencies["@clipwhy/core"]).toBeDefined();
  });
});
