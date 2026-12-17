import { ChangeRequest } from "../../models/change-request.model.js";
import { Project } from "../../models/project.model.js";
import { recordAudit } from "../../services/audit.service.js";
import { conflict, notFound } from "../../utils/api-error.js";
import { serializeChange } from "../../utils/serializers.js";
import { assertObjectId } from "../projects/project.service.js";

async function findProject(ownerId, projectId) {
  assertObjectId(projectId, "project");
  const project = await Project.findOne({ _id: projectId, owner: ownerId }).lean();
  if (!project) {
    throw notFound("The requested project was not found.");
  }
  return project;
}

async function findChange(projectId, changeId) {
  assertObjectId(changeId, "change request");
  const change = await ChangeRequest.findOne({
    _id: changeId,
    project: projectId
  });
  if (!change) {
    throw notFound("The requested change request was not found.");
  }
  return change;
}

export async function listChanges(ownerId, projectId) {
  const project = await findProject(ownerId, projectId);
  const changes = await ChangeRequest.find({ project: project._id })
    .sort({ createdAt: -1 })
    .lean();
  return changes.map(serializeChange);
}

export async function createChange(ownerId, projectId, input) {
  const project = await findProject(ownerId, projectId);
  if (project.status === "draft") {
    throw conflict(
      "PROJECT_NOT_ACTIVE",
      "Share and activate the project before recording change requests."
    );
  }
  if (project.status !== "active") {
    throw conflict("PROJECT_ARCHIVED", "An archived project is read-only.");
  }

  const change = await ChangeRequest.create({
    ...input,
    project: project._id,
    createdBy: ownerId,
    status: "pending"
  });

  await recordAudit({
    projectId: project._id,
    actorType: "freelancer",
    actorName: "Project owner",
    action: "change.created",
    entityType: "change_request",
    entityId: change._id,
    metadata: {
      title: change.title,
      additionalMinutes: change.additionalMinutes,
      additionalFeePaise: change.additionalFeePaise
    }
  });

  return serializeChange(change);
}

export async function updateChange(ownerId, projectId, changeId, input) {
  const project = await findProject(ownerId, projectId);
  if (project.status !== "active") {
    throw conflict(
      project.status === "draft" ? "PROJECT_NOT_ACTIVE" : "PROJECT_ARCHIVED",
      "Only active projects can change requests."
    );
  }
  const change = await findChange(project._id, changeId);
  if (change.status !== "pending") {
    throw conflict(
      "CHANGE_NOT_PENDING",
      "Only pending change requests can be edited."
    );
  }

  Object.assign(change, input);
  await change.save();

  await recordAudit({
    projectId: project._id,
    actorType: "freelancer",
    actorName: "Project owner",
    action: "change.updated",
    entityType: "change_request",
    entityId: change._id,
    metadata: {
      title: change.title,
      additionalMinutes: change.additionalMinutes,
      additionalFeePaise: change.additionalFeePaise
    }
  });

  return serializeChange(change);
}

export async function withdrawChange(ownerId, projectId, changeId) {
  const project = await findProject(ownerId, projectId);
  if (project.status !== "active") {
    throw conflict(
      project.status === "draft" ? "PROJECT_NOT_ACTIVE" : "PROJECT_ARCHIVED",
      "Only active projects can withdraw change requests."
    );
  }
  const change = await findChange(project._id, changeId);

  const withdrawn = await ChangeRequest.findOneAndUpdate(
    { _id: change._id, project: project._id, status: "pending" },
    { $set: { status: "withdrawn" } },
    { returnDocument: "after" }
  ).lean();

  if (!withdrawn) {
    throw conflict(
      "CHANGE_NOT_PENDING",
      "Only pending change requests can be withdrawn."
    );
  }

  await recordAudit({
    projectId: project._id,
    actorType: "freelancer",
    actorName: "Project owner",
    action: "change.withdrawn",
    entityType: "change_request",
    entityId: withdrawn._id,
    metadata: { title: withdrawn.title }
  });

  return serializeChange(withdrawn);
}
