import mongoose from "mongoose";
import { User } from "../models/user.model.js";
import { unauthorized } from "../utils/api-error.js";
import {
  SESSION_COOKIE,
  verifySession
} from "../utils/security.js";

export async function requireAuth(req, _res, next) {
  try {
    const token = req.cookies?.[SESSION_COOKIE];
    if (!token) {
      throw unauthorized();
    }

    const payload = verifySession(token);
    if (!mongoose.isValidObjectId(payload.sub)) {
      throw unauthorized("Your session is no longer valid.");
    }

    const user = await User.findById(payload.sub);
    if (!user) {
      throw unauthorized("Your session is no longer valid.");
    }

    req.user = user;
    next();
  } catch (error) {
    if (error.status) {
      next(error);
      return;
    }
    next(unauthorized("Your session has expired. Please sign in again."));
  }
}
