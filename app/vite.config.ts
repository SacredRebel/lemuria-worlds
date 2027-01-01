import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
// @ts-expect-error a plain script
import { mapBeside } from "./scripts/one-address.mjs";

import {existsSync} from "fs";

/** Worlds whose models have their own build step (npm run assets:realms): offered only where they were made. */
const REALMS = {celestial: "materials.glb", "star-calendar": "collision.glb"};
const realms = Object.entries(REALMS).filter(([id, f]) => existsSync(path.resolve(__dirname, "../assets/export/worlds", id, f))).map(([id]) => id);

// Lemuria Worlds. 3D assets live in ../assets/export (Git LFS) and are served from the site root.
export default defineConfig({
  server: { host: "::", port: 8080, fs: { allow: [".."] } },
  publicDir: path.resolve(__dirname, "../assets/export"),
  plugins: [react(), mapBeside()],
  define: { __REALMS__: JSON.stringify(realms) },
  resolve: { alias: { "@": path.resolve(__dirname, "./src") } },
  build: { chunkSizeWarningLimit: 2500 },
});
