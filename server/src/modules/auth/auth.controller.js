import bcrypt from "bcryptjs";
import { User } from "../../models/user.model.js";
import { ApiError, unauthorized } from "../../utils/api-error.js";
import { serializeUser } from "../../utils/serializers.js";
import {
  SESSION_COOKIE,
  sessionCookieOptions,
  signSession
} from "../../utils/security.js";
import { loginSchema, registerSchema } from "./auth.schemas.js";

function startSession(res, user) {
  res.cookie(SESSION_COOKIE, signSession(user._id), sessionCookieOptions());
}

export async function register(req, res) {
  const input = registerSchema.parse(req.body);
  const email = input.email.toLowerCase();

  const existing = await User.exists({ email });
  if (existing) {
    throw new ApiError(
      409,
      "EMAIL_IN_USE",
      "An account with this email already exists."
    );
  }

  const passwordHash = await bcrypt.hash(input.password, 10);
  const user = await User.create({
    name: input.name,
    email,
    passwordHash
  });

  startSession(res, user);
  res.status(201).json({ data: { user: serializeUser(user) } });
}

export async function login(req, res) {
  const input = loginSchema.parse(req.body);
  const user = await User.findOne({
    email: input.email.toLowerCase()
  }).select("+passwordHash");

  const valid = user && (await bcrypt.compare(input.password, user.passwordHash));
  if (!valid) {
    throw unauthorized("Email or password is incorrect.");
  }

  startSession(res, user);
  res.json({ data: { user: serializeUser(user) } });
}

export function logout(_req, res) {
  res.clearCookie(SESSION_COOKIE, {
    httpOnly: true,
    secure: sessionCookieOptions().secure,
    sameSite: "lax",
    path: "/"
  });
  res.status(204).end();
}

export function me(req, res) {
  res.json({ data: { user: serializeUser(req.user) } });
}
