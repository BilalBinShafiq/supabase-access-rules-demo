import { defineConfig } from "vite";

export default defineConfig({
  server: { port: 47300, strictPort: true },
  build: { target: "es2022" },
});
