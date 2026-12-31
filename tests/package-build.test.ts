// @vitest-environment node
import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { gzipSync } from "node:zlib";
import ts from "typescript";
import { expect, it } from "vitest";
import { build } from "vite";

it("emits declarations without comments", () => {
  const root = mkdtempSync(join(tmpdir(), "vue-colorful-declarations-"));
  try {
    execFileSync(process.execPath, ["node_modules/typescript/bin/tsc", "-p", "tsconfig.build.json", "--outDir", root]);
    const files = readdirSync(root).filter(file => file.endsWith(".d.ts"));
    expect(files).toContain("color.d.ts");
    for (const file of files) {
      const source = readFileSync(join(root, file), "utf8");
      const scanner = ts.createScanner(ts.ScriptTarget.Latest, false, ts.LanguageVariant.Standard, source);
      const comments = [];
      for (let token = scanner.scan(); token !== ts.SyntaxKind.EndOfFileToken; token = scanner.scan()) {
        if (token === ts.SyntaxKind.SingleLineCommentTrivia || token === ts.SyntaxKind.MultiLineCommentTrivia) {
          comments.push(scanner.getTokenText());
        }
      }
      expect(comments, file).toEqual([]);
    }
    expect(readFileSync(join(root, "color.d.ts"), "utf8")).toContain("export declare function parseColor");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

it("tree-shakes the published package and includes its stylesheet", async () => {
  const root = mkdtempSync(join(tmpdir(), "vue-colorful-package-"));
  try {
    const library = await build({ logLevel: "silent", build: { write: false } });
    const libraryOutput = Array.isArray(library) && library.length === 1 ? library[0] : library;
    if (Array.isArray(libraryOutput) || !("output" in libraryOutput)) throw new Error("Expected one library build");

    const packageDir = join(root, "node_modules", "@teckel", "vue-colorful");
    mkdirSync(packageDir, { recursive: true });
    writeFileSync(join(packageDir, "package.json"), readFileSync("package.json"));
    for (const file of libraryOutput.output) {
      const path = join(packageDir, "dist", file.fileName);
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, file.type === "chunk" ? file.code : file.source);
    }

    const entry = join(root, "app.js");
    writeFileSync(entry, 'import { HexColorPicker } from "@teckel/vue-colorful"; globalThis.picker = HexColorPicker;');
    const consumer = await build({
      configFile: false,
      root,
      logLevel: "silent",
      build: { write: false, rollupOptions: { input: entry, external: ["vue"] } },
    });
    if (Array.isArray(consumer) || !("output" in consumer)) throw new Error("Expected one consumer build");
    const javascript = consumer.output.find(file => file.type === "chunk");
    if (!javascript || javascript.type !== "chunk") throw new Error("Expected a JavaScript bundle");
    expect(javascript.code).toContain("HexColorPicker");
    expect(javascript.code).not.toContain("Unsupported color function");
    const css = consumer.output.find(file => file.type === "asset" && file.fileName.endsWith(".css"));
    expect(css?.type === "asset" && css.source.toString()).toContain(".vue-colorful");
    console.log(`HexColorPicker JavaScript: ${Buffer.byteLength(javascript.code)} bytes minified, ${(gzipSync(javascript.code).length / 1024).toFixed(1)} KB gzipped (excluding CSS)`);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
