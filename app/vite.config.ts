import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
// @ts-expect-error a plain script
import { mapBeside } from "./scripts/one-address.mjs";

// Lemuria Worlds. 3D assets live in ../assets/export (Git LFS) and are served from the site root.
export default defineConfig({
  server: { host: "::", port: 8080, fs: { allow: [".."] } },
  publicDir: path.resolve(__dirname, "../assets/export"),
  plugins: [react(), mapBeside()],
  resolve: { alias: { "@": path.resolve(__dirname, "./src") } },
  build: { chunkSizeWarningLimit: 2500 },
});
