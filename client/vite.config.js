import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";

// The client imports shared game constants from ../shared (repo root).
// fs.allow lets the dev server serve files outside client/.
// Multi-page build: index.html = live game, preview.html = isolated rebuild preview.
export default defineConfig({
  plugins: [react()],
  server: {
    fs: {
      allow: [fileURLToPath(new URL("..", import.meta.url))],
    },
  },
  build: {
    rollupOptions: {
      input: {
        index: fileURLToPath(new URL("./index.html", import.meta.url)),
        preview: fileURLToPath(new URL("./preview.html", import.meta.url)),
        previewD1: fileURLToPath(new URL("./preview-d1.html", import.meta.url)),
        previewFase3: fileURLToPath(new URL("./preview-fase3.html", import.meta.url)),
      },
    },
  },
});
