export function serializeUser(user) {
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    createdAt: user.createdAt
  };
}

export function serializeProject(project) {
  return {
    id: String(project._id),
    title: project.title,
    clientName: project.clientName,
    scopeSummary: project.scopeSummary,
    originalMinutes: project.originalMinutes,
    originalFeePaise: project.originalFeePaise,
    status: project.status,
    shareEnabled: Boolean(project.shareEnabled),
    shareCreatedAt: project.shareCreatedAt,
    createdAt: project.createdAt,
    updatedAt: project.updatedAt
  };
}

export function serializeChange(change) {
  return {
    id: String(change._id),
    projectId: String(change.project),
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

export function serializeAudit(event) {
  return {
    id: String(event._id),
    actorType: event.actorType,
    actorName: event.actorName,
    action: event.action,
    entityType: event.entityType,
    entityId: String(event.entityId),
    metadata: event.metadata || {},
    createdAt: event.createdAt
  };
}
