import { ChangeRequest } from "../../models/change-request.model.js";
import { Project } from "../../models/project.model.js";
import { summarizeAgreement } from "../../services/agreement.service.js";
import { recordAudit } from "../../services/audit.service.js";
import { ApiError, conflict, notFound } from "../../utils/api-error.js";
import { hashShareToken } from "../../utils/security.js";

const invalidLink = () =>
  new ApiError(
    404,
    "INVALID_CLIENT_LINK",
    "This client link is invalid, disabled or has been replaced."
  );

function serializePortalChange(change) {
  return {
    id: String(change._id),
    title: change.title,
    description: change.description,
    additionalMinutes: change.additionalMinutes,
    additionalFeePaise: change.additionalFeePaise,
    status: change.status,
    decisionNote: change.decisionNote || "",
    decidedAt: change.decidedAt,
    createdAt: change.createdAt,
    updatedAt: change.updatedAt
  };
}

async function findSharedProject(token) {
  if (
    typeof token !== "string" ||
    !/^[A-Za-z0-9_-]{43}$/.test(token)
  ) {
    throw invalidLink();
  }

  const project = await Project.findOne({
    shareTokenHash: hashShareToken(token),
    shareEnabled: true,
    status: "active"
  })
    .populate("owner", "name")
    .lean();

  if (!project || !project.owner) {
    throw invalidLink();
  }
  return project;
}

function buildPortalView(project, changes) {
  const visibleChanges = changes.filter((change) => change.status !== "withdrawn");
  return {
    freelancer: { name: project.owner.name },
    project: {
      title: project.title,
      clientName: project.clientName,
      scopeSummary: project.scopeSummary
    },
    agreement: summarizeAgreement(project, changes),
    changeRequests: visibleChanges.map(serializePortalChange)
  };
}

export async function getPortalView(token) {
  const project = await findSharedProject(token);
  const changes = await ChangeRequest.find({ project: project._id })
    .sort({ createdAt: -1 })
    .lean();
  return buildPortalView(project, changes);
}

export async function decideChange(token, changeId, input) {
  const project = await findSharedProject(token);
  if (!/^[a-f\d]{24}$/i.test(changeId)) {
    throw notFound("The requested change request was not found.");
  }

  const decision = input.decision;
  const updated = await ChangeRequest.findOneAndUpdate(
    {
      _id: changeId,
      project: project._id,
      status: "pending"
    },
    {
      $set: {
        status: decision,
        decisionNote: input.note,
        decidedAt: new Date()
      }
    },
    { returnDocument: "after", runValidators: true }
  ).lean();

  if (!updated) {
    const existing = await ChangeRequest.findOne({
      _id: changeId,
      project: project._id
    }).lean();
    if (!existing) {
      throw notFound("The requested change request was not found.");
    }
    if (existing.status === "withdrawn") {
      throw conflict(
        "CHANGE_NOT_PENDING",
        "This request was withdrawn by the freelancer."
      );
    }
    throw conflict(
      "ALREADY_DECIDED",
      `This request has already been ${existing.status}.`
    );
  }

  await recordAudit({
    projectId: project._id,
    actorType: "client",
    actorName: project.clientName,
    action: `change.${decision}`,
    entityType: "change_request",
    entityId: updated._id,
    metadata: {
      title: updated.title,
      additionalMinutes: updated.additionalMinutes,
      additionalFeePaise: updated.additionalFeePaise
    }
  });

  const changes = await ChangeRequest.find({ project: project._id })
    .sort({ createdAt: -1 })
    .lean();

  return {
    change: serializePortalChange(updated),
    agreement: summarizeAgreement(project, changes)
  };
}
