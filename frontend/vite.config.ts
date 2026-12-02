import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const buildTime = Date.now().toString();

// Relative base works both on https://<user>.github.io/<repo>/ and custom domains
export default defineConfig({
  plugins: [
    react(),
    {
      name: "inject-build-time-in-html",
      transformIndexHtml(html: string): string {
        return html.replace(/__BUILD_TIME__/g, buildTime);
      },
    },
  ],
  base: "./",
  define: {
    __BUILD_TIME__: JSON.stringify(buildTime),
  },
});
