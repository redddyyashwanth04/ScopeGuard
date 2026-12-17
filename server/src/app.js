import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import mongoose from "mongoose";
import { env } from "./config/env.js";
import { errorHandler, notFoundHandler } from "./middleware/error.js";
import { authRouter } from "./modules/auth/auth.routes.js";
import { portalRouter } from "./modules/portal/portal.routes.js";
import { projectRouter } from "./modules/projects/project.routes.js";
import { requireAuth } from "./middleware/auth.js";

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const clientDist = path.resolve(currentDir, "../../client/dist");
const clientIndex = path.join(clientDist, "index.html");

export function createApp() {
  const app = express();

  app.disable("x-powered-by");
  // One reverse proxy terminates TLS on managed hosts such as Render.
  app.set("trust proxy", env.isProduction ? 1 : false);
  app.use(helmet());
  app.use(
    cors({
      origin: env.clientUrl,
      credentials: true
    })
  );
  app.use(express.json({ limit: "100kb" }));
  app.use(cookieParser());

  app.get("/api/health", (_req, res) => {
    res.json({
      data: {
        status: "ok",
        database: mongoose.connection.readyState === 1 ? "connected" : "disconnected"
      }
    });
  });

  app.use("/api/auth", authRouter);
  app.use("/api/projects", requireAuth, projectRouter);
  app.use("/api/portal", portalRouter);
  app.use("/api", notFoundHandler);

  if (fs.existsSync(clientIndex)) {
    app.use(express.static(clientDist));
    app.use((req, res, next) => {
      if (req.method === "GET" && !req.path.startsWith("/api")) {
        res.sendFile(clientIndex);
        return;
      }
      next();
    });
  }

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
