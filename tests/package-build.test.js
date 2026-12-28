// @vitest-environment node
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { expect, it } from "vitest";
import { build } from "vite";

it("includes the stylesheet when a consumer bundles the published package", async () => {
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
    expect(javascript?.type === "chunk" && javascript.code).not.toContain("Unsupported color function");
    const css = consumer.output.find(file => file.type === "asset" && file.fileName.endsWith(".css"));
    expect(css?.type === "asset" && css.source.toString()).toContain(".vue-colorful");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
