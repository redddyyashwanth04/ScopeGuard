import mongoose from "mongoose";
import { AuditEvent } from "../../models/audit-event.model.js";
import { ChangeRequest } from "../../models/change-request.model.js";
import { Project } from "../../models/project.model.js";
import { summarizeAgreement } from "../../services/agreement.service.js";
import { recordAudit } from "../../services/audit.service.js";
import { conflict, notFound } from "../../utils/api-error.js";
import {
  createShareToken,
  hashShareToken
} from "../../utils/security.js";
import {
  serializeAudit,
  serializeChange,
  serializeProject
} from "../../utils/serializers.js";

export function assertObjectId(value, label = "resource") {
  if (!mongoose.isValidObjectId(value)) {
    throw notFound(`The requested ${label} was not found.`);
  }
}

async function findOwnedProject(ownerId, projectId) {
  assertObjectId(projectId, "project");
  const project = await Project.findOne({ _id: projectId, owner: ownerId }).lean();
  if (!project) {
    throw notFound("The requested project was not found.");
  }
  return project;
}

export async function listProjects(ownerId) {
  const projects = await Project.find({ owner: ownerId })
    .sort({ updatedAt: -1 })
    .lean();
  const projectIds = projects.map((project) => project._id);
  const changes = await ChangeRequest.find({ project: { $in: projectIds } }).lean();
  const grouped = new Map(projectIds.map((id) => [String(id), []]));

  for (const change of changes) {
    grouped.get(String(change.project)).push(change);
  }

  return projects.map((project) => {
    const projectChanges = grouped.get(String(project._id)) || [];
    return {
      ...serializeProject(project),
      summary: summarizeAgreement(project, projectChanges),
      pendingCount: projectChanges.filter((change) => change.status === "pending").length,
      totalChanges: projectChanges.filter((change) => change.status !== "withdrawn").length
    };
  });
}

export async function createProject(ownerId, input) {
  const project = await Project.create({
    ...input,
    owner: ownerId,
    status: "draft",
    shareEnabled: false
  });

  await recordAudit({
    projectId: project._id,
    actorType: "freelancer",
    actorName: "Project owner",
    action: "project.created",
    entityType: "project",
    entityId: project._id
  });

  return serializeProject(project);
}

export async function getProjectDetails(ownerId, projectId) {
  const project = await findOwnedProject(ownerId, projectId);
  const [changes, audit] = await Promise.all([
    ChangeRequest.find({ project: project._id }).sort({ createdAt: -1 }).lean(),
    AuditEvent.find({ project: project._id }).sort({ createdAt: -1 }).limit(50).lean()
  ]);

  return {
    project: serializeProject(project),
    changes: changes.map(serializeChange),
    summary: summarizeAgreement(project, changes),
    audit: audit.map(serializeAudit)
  };
}

export async function updateProject(ownerId, projectId, input) {
  const project = await findOwnedProject(ownerId, projectId);
  if (project.status !== "draft") {
    throw conflict(
      "BASELINE_LOCKED",
      "The original agreement is locked once sharing begins."
    );
  }

  const updated = await Project.findOneAndUpdate(
    { _id: project._id, owner: ownerId, status: "draft" },
    { $set: input },
    { returnDocument: "after", runValidators: true }
  ).lean();

  if (!updated) {
    throw conflict("PROJECT_CHANGED", "The project changed. Refresh and try again.");
  }

  await recordAudit({
    projectId: updated._id,
    actorType: "freelancer",
    actorName: "Project owner",
    action: "project.baseline_updated",
    entityType: "project",
    entityId: updated._id
  });

  return serializeProject(updated);
}

async function updateShare(ownerId, projectId, changes, action) {
  const updated = await Project.findOneAndUpdate(
    { _id: projectId, owner: ownerId },
    { $set: changes },
    { returnDocument: "after", runValidators: true }
  ).lean();

  if (!updated) {
    throw notFound("The requested project was not found.");
  }

  await recordAudit({
    projectId: updated._id,
    actorType: "freelancer",
    actorName: "Project owner",
    action,
    entityType: "project",
    entityId: updated._id
  });

  return updated;
}

export async function enableShare(ownerId, projectId) {
  const project = await findOwnedProject(ownerId, projectId);
  if (project.status === "archived") {
    throw conflict("PROJECT_ARCHIVED", "An archived project cannot be shared.");
  }
  if (project.shareEnabled) {
    throw conflict(
      "SHARE_ALREADY_ACTIVE",
      "The client link is already active. Rotate it to create a new link."
    );
  }

  const shareToken = createShareToken();
  const updated = await updateShare(
    ownerId,
    project._id,
    {
      status: "active",
      shareEnabled: true,
      shareTokenHash: hashShareToken(shareToken),
      shareCreatedAt: new Date()
    },
    project.status === "draft" ? "project.activated_and_shared" : "project.share_enabled"
  );

  return {
    project: serializeProject(updated),
    shareToken,
    portalPath: `/portal/${shareToken}`
  };
}

export async function rotateShare(ownerId, projectId) {
  const project = await findOwnedProject(ownerId, projectId);
  if (project.status !== "active") {
    throw conflict(
      "PROJECT_NOT_ACTIVE",
      "Only an active project can have a client link."
    );
  }

  const shareToken = createShareToken();
  const updated = await updateShare(
    ownerId,
    project._id,
    {
      shareEnabled: true,
      shareTokenHash: hashShareToken(shareToken),
      shareCreatedAt: new Date()
    },
    "project.share_rotated"
  );

  return {
    project: serializeProject(updated),
    shareToken,
    portalPath: `/portal/${shareToken}`
  };
}

export async function disableShare(ownerId, projectId) {
  const project = await findOwnedProject(ownerId, projectId);
  if (project.status === "archived") {
    throw conflict("PROJECT_ARCHIVED", "This project is already archived.");
  }

  const updated = await updateShare(
    ownerId,
    project._id,
    { shareEnabled: false, shareTokenHash: null, shareCreatedAt: null },
    "project.share_disabled"
  );
  return serializeProject(updated);
}

export async function archiveProject(ownerId, projectId) {
  const project = await findOwnedProject(ownerId, projectId);
  if (project.status === "archived") {
    throw conflict("PROJECT_ARCHIVED", "This project is already archived.");
  }

  const updated = await updateShare(
    ownerId,
    project._id,
    {
      status: "archived",
      shareEnabled: false,
      shareTokenHash: null,
      shareCreatedAt: null
    },
    "project.archived"
  );
  return serializeProject(updated);
}
