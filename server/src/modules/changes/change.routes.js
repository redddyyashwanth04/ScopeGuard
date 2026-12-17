import { Router } from "express";
import { asyncHandler } from "../../utils/async-handler.js";
import { create, index, update, withdraw } from "./change.controller.js";

export const changeRouter = Router({ mergeParams: true });

changeRouter.get("/", index);
changeRouter.post("/", create);
changeRouter.patch("/:changeId", update);
changeRouter.delete("/:changeId", withdraw);
