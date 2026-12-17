import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: "127.0.0.1",
    proxy: {
      "^/(api/|health|admin)": {
        target: "http://127.0.0.1:8788",
        changeOrigin: false,
      },
    },
  },
  test: { environment: "jsdom", include: ["tests/**/*.test.ts*"] },
  build: { assetsInlineLimit: 0 },
});
