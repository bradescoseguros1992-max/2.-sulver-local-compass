import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

const rootDir = fileURLToPath(new URL(".", import.meta.url));

export default defineConfig({
  root: rootDir,
  base: "/",
  envDir: false,
  envPrefix: ["VITE_SULVER_API_MODE"],
  publicDir: resolve(rootDir, "public"),
  resolve: { tsconfigPaths: true },
  plugins: [react(), tailwindcss()],
  build: {
    outDir: resolve(rootDir, "../../generated-artifacts/sulverdesign-cpanel-site"),
    emptyOutDir: true,
    sourcemap: false,
  },
});
