import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";

const currentDir = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(currentDir, "../../../.env"), quiet: true });

const nodeEnv = process.env.NODE_ENV || "development";
const fallbackSecret = "local-development-only-change-this-secret";

if (nodeEnv === "production" && !process.env.JWT_SECRET) {
  throw new Error("JWT_SECRET must be configured in production.");
}

export const env = Object.freeze({
  nodeEnv,
  isProduction: nodeEnv === "production",
  isTest: nodeEnv === "test",
  port: Number(process.env.PORT || 4000),
  mongoUri: process.env.MONGO_URI || "mongodb://127.0.0.1:27017/scopeguard",
  jwtSecret: process.env.JWT_SECRET || fallbackSecret,
  clientUrl: process.env.CLIENT_URL || "http://localhost:5173",
  cookieSecure:
    process.env.COOKIE_SECURE === "true" ||
    (nodeEnv === "production" && process.env.COOKIE_SECURE !== "false")
});
