import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: "127.0.0.1", port: 5173, strictPort: true,
    // Design files and QA screenshots live next to the app; the dev server must not watch them
    // (a headless browser profile in qa/ locks its files and crashes the watcher).
    watch: { ignored: ["**/qa/**", "**/generated/**", "**/research/**", "**/directions/**", "**/tools/**", "**/assets/**"] },
  },
  // Two pages: the mini app (index.html) and the admin panel (admin.html).
  build: { target: "es2020", rollupOptions: { input: { main: "index.html", admin: "admin.html" } } },
});
