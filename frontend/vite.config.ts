import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Relative base works both on https://<user>.github.io/<repo>/ and custom domains
export default defineConfig({
  plugins: [react()],
  base: "./",
  define: {
    __BUILD_TIME__: JSON.stringify(Date.now().toString()),
  },
});
