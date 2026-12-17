import { Router } from "express";
import { asyncHandler } from "../../utils/async-handler.js";
import { changeRouter } from "../changes/change.routes.js";
import {
  archive,
  create,
  disableClientLink,
  enableClientLink,
  index,
  rotateClientLink,
  show,
  update
} from "./project.controller.js";

export const projectRouter = Router();

projectRouter.get("/", index);
projectRouter.post("/", create);
projectRouter.get("/:projectId", show);
projectRouter.patch("/:projectId", update);
projectRouter.post("/:projectId/share/enable", enableClientLink);
projectRouter.post("/:projectId/share/rotate", rotateClientLink);
projectRouter.delete("/:projectId/share", disableClientLink);
projectRouter.post("/:projectId/archive", archive);

// Nested change-request routes use the same authenticated project context.
projectRouter.use("/:projectId/changes", changeRouter);
