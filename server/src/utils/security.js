import crypto from "node:crypto";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";

export const SESSION_COOKIE = "scopeguard_session";
const SESSION_DURATION_MS = 7 * 24 * 60 * 60 * 1000;

export function signSession(userId) {
  return jwt.sign({ sub: String(userId) }, env.jwtSecret, {
    expiresIn: "7d"
  });
}

export function verifySession(token) {
  return jwt.verify(token, env.jwtSecret);
}

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    secure: env.cookieSecure,
    sameSite: "lax",
    maxAge: SESSION_DURATION_MS,
    path: "/"
  };
}

export function createShareToken() {
  return crypto.randomBytes(32).toString("base64url");
}

export function hashShareToken(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}
