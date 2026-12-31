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
  await vite.listen();
  return async () => {
    server.kill();
    await vite.close();
  };
}

