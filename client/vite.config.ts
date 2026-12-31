import { defineConfig, loadEnv } from "vite";
export default defineConfig(({ mode }) => ({
  server: {
    host: "127.0.0.1",
    strictPort: true,
    proxy: {
      "/api":
        "http://127.0.0.1:" +
        (process.env.PORT || loadEnv(mode, "..", "").PORT || 3000),
    },
  },
  envDir: "..",
}));

