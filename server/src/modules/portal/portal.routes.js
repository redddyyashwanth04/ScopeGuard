import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { env } from "../../config/env.js";
import { asyncHandler } from "../../utils/async-handler.js";
import { decide, show } from "./portal.controller.js";

const decisionLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 60,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  skip: () => env.isTest,
  message: {
    error: {
      code: "RATE_LIMITED",
      message: "Too many decision attempts. Please wait a few minutes."
    }
  }
});

export const portalRouter = Router();

portalRouter.get("/:token", asyncHandler(show));
portalRouter.post(
  "/:token/changes/:changeId/decision",
  decisionLimiter,
  asyncHandler(decide)
);
