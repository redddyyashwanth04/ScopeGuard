import { asyncHandler } from "../../utils/async-handler.js";
import {
  archiveProject,
  createProject,
  disableShare,
  enableShare,
  getProjectDetails,
  listProjects,
  rotateShare,
  updateProject
} from "./project.service.js";
import { createProjectSchema, updateProjectSchema } from "./project.schemas.js";

export const index = asyncHandler(async (req, res) => {
  const projects = await listProjects(req.user._id);
  res.json({ data: { projects } });
});

export const create = asyncHandler(async (req, res) => {
  const input = createProjectSchema.parse(req.body);
  const project = await createProject(req.user._id, input);
  res.status(201).json({ data: { project } });
});

export const show = asyncHandler(async (req, res) => {
  const details = await getProjectDetails(req.user._id, req.params.projectId);
  res.json({ data: details });
});

export const update = asyncHandler(async (req, res) => {
  const input = updateProjectSchema.parse(req.body);
  const project = await updateProject(req.user._id, req.params.projectId, input);
  res.json({ data: { project } });
});

export const enableClientLink = asyncHandler(async (req, res) => {
  const result = await enableShare(req.user._id, req.params.projectId);
  res.json({ data: result });
});

export const rotateClientLink = asyncHandler(async (req, res) => {
  const result = await rotateShare(req.user._id, req.params.projectId);
  res.json({ data: result });
});

export const disableClientLink = asyncHandler(async (req, res) => {
  const project = await disableShare(req.user._id, req.params.projectId);
  res.json({ data: { project } });
});

export const archive = asyncHandler(async (req, res) => {
  const project = await archiveProject(req.user._id, req.params.projectId);
  res.json({ data: { project } });
});
