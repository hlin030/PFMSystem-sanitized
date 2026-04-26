import { copyFileSync, mkdirSync } from "node:fs";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { resolve } from "node:path";

const accountingDataFiles = [
  "accounting-month-ledger.js",
  "accounting-month-categories.js",
  "accounting-income-categories.js",
];

function copyAccountingDataPlugin() {
  return {
    name: "copy-accounting-data",
    writeBundle() {
      const distDir = resolve(__dirname, "dist");
      mkdirSync(distDir, { recursive: true });
      copyFileSync(resolve(distDir, "accounting.html"), resolve(distDir, "index.html"));
      accountingDataFiles.forEach((file) => {
        copyFileSync(resolve(__dirname, file), resolve(distDir, file));
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), copyAccountingDataPlugin()],
  server: {
    proxy: {
      "/api": "http://127.0.0.1:8000",
    },
  },
  build: {
    target: "es2019",
    assetsDir: "static",
    rollupOptions: {
      input: {
        accounting: resolve(__dirname, "accounting.html"),
      },
    },
  },
});
