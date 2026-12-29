import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
export default defineConfig(async ({ mode, command }) => ({
  build: { rollupOptions: { input: ["index.html", "privacy.html"] } },
  plugins: [
    react(),
    tailwindcss(),
    ...(mode === "localdemo" && command === "serve"
      ? [(await import("./scripts/demo.ts")).demo]
      : []),
  ],
  server: {
    host: "127.0.0.1",
    port: 5173,
    strictPort: true,
    fs: {
      deny: [".env", ".env.*", "*.{crt,pem}", "**/.git/**", "**/.testdb/**"],
    },
  },
}));
