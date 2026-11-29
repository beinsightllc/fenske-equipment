import { readdirSync, statSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { defineConfig } from "vite";

const root = resolve(".");

function htmlEntries(dir, entries = {}) {
  for (const name of readdirSync(dir)) {
    if (name === "node_modules" || name === "dist" || name === "public" || name.startsWith(".")) continue;
    const full = join(dir, name);
    if (statSync(full).isDirectory()) htmlEntries(full, entries);
    else if (name.endsWith(".html")) {
      const rel = relative(root, full).replaceAll("\\", "/");
      entries[rel.replace(/\.html$/, "").replaceAll("/", "_")] = full;
    }
  }
  return entries;
}

export default defineConfig({
  base: "/fenske-equipment/",
  appType: "mpa",
  server: {
    host: "0.0.0.0",
    port: 5173,
    strictPort: true,
  },
  preview: {
    host: "0.0.0.0",
    port: 5173,
    strictPort: true,
  },
  build: {
    rollupOptions: {
      input: htmlEntries(root),
    },
  },
});
