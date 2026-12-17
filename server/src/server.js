import { createApp } from "./app.js";
import { connectDatabase, disconnectDatabase } from "./config/db.js";
import { env } from "./config/env.js";

async function start() {
  await connectDatabase();
  const app = createApp();
  const server = app.listen(env.port, () => {
    console.log(`ScopeGuard API listening on http://localhost:${env.port}`);
  });

  async function shutdown(signal) {
    console.log(`${signal} received. Closing ScopeGuard cleanly.`);
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  }

  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
}

start().catch((error) => {
  console.error("ScopeGuard failed to start:", error);
  process.exit(1);
});
