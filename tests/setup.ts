import { setTimeout as delay } from "node:timers/promises";
import { fork } from "node:child_process";
import { createServer } from "vite";
export default async function setup() {
  const server = fork("server/src/start.ts", [], {
    execArgv: ["--import", "tsx"],
    env: {
      NODE_ENV: "test",
      AI_MODE: "fixture",
      PORT: "5328",
      CLIENT_ORIGIN: "http://127.0.0.1:5327",
      RATE_LIMIT_PER_MINUTE: "100",
      SystemRoot: process.env.SystemRoot,
      PATH: process.env.PATH,
    },
  });
  const vite = await createServer({
    root: "client",
    server: {
      hmr: false,
      host: "127.0.0.1",
      proxy: { "/api": "http://127.0.0.1:5328" },
      port: 5327,
      strictPort: true,
    },
  });
  try {
    const deadline = Date.now() + 45000;
    while (true) {
      if (server.exitCode !== null || Date.now() >= deadline)
        throw new Error("Fixture backend failed to start");
      const health = await fetch("http://127.0.0.1:5328/api/health", {
        signal: AbortSignal.timeout(1500),
      })
        .then((response) => response.json())
        .catch(() => null);
      if (health?.mode === "fixture" && health.available) break;
      await delay(150);
    }
    await vite.listen();
  } catch (error) {
    server.kill();
    await vite.close();
    throw error;
  }
  return async () => {
    server.kill();
    await vite.close();
  };
}
