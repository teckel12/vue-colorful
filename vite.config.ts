import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [{
    name: "include-library-styles",
    apply: "build",
    renderChunk(code, chunk) {
      if (chunk.isEntry) return { code: `import "./style.css";\n${code}`, map: null };
    },
  }],
  build: {
    lib: { entry: "src/index.ts", formats: ["es"], fileName: () => "index.js", cssFileName: "style" },
    rollupOptions: { external: ["vue"] },
  },
  test: {
    environment: "jsdom",
    reporters: "default",
    coverage: { provider: "v8", thresholds: { statements: 100, branches: 100, functions: 100, lines: 100 } },
  },
});
