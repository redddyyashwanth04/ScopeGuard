import { asyncHandler } from "../../utils/async-handler.js";
import {
  createChange,
  listChanges,
  updateChange,
  withdrawChange
} from "./change.service.js";
import { createChangeSchema, updateChangeSchema } from "./change.schemas.js";

export const index = asyncHandler(async (req, res) => {
  const changes = await listChanges(req.user._id, req.params.projectId);
  res.json({ data: { changes } });
});

export const create = asyncHandler(async (req, res) => {
  const input = createChangeSchema.parse(req.body);
  const change = await createChange(req.user._id, req.params.projectId, input);
  res.status(201).json({ data: { change } });
});

export const update = asyncHandler(async (req, res) => {
  const input = updateChangeSchema.parse(req.body);
  const change = await updateChange(
    req.user._id,
    req.params.projectId,
    req.params.changeId,
    input
  );
  res.json({ data: { change } });
});

export const withdraw = asyncHandler(async (req, res) => {
  const change = await withdrawChange(
    req.user._id,
    req.params.projectId,
    req.params.changeId
  );
  res.json({ data: { change } });
});
