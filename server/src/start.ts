import express from "express";
import { fileURLToPath } from "node:url";
import { app } from "./app.ts";
const server = app(
  process.argv.includes("--production")
    ? { ...process.env, NODE_ENV: "production" }
    : process.env,
);
server.get("/workspace", (_req, res) =>
  res.sendFile(
    fileURLToPath(new URL("../../client/dist/index.html", import.meta.url)),
  ),
);
server.use(
  express.static(fileURLToPath(new URL("../../client/dist/", import.meta.url))),
);
const port = Number(process.env.PORT) || 3000;
const host = process.argv.includes("--production") ? "0.0.0.0" : "127.0.0.1";
server.listen(port, host, () =>
  console.log("BriefReady listening on port " + port),
);
