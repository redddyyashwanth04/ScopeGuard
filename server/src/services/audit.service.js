import { AuditEvent } from "../models/audit-event.model.js";

export function recordAudit({
  projectId,
  actorType,
  actorName,
  action,
  entityType,
  entityId,
  metadata = {}
}) {
  return AuditEvent.create({
    project: projectId,
    actorType,
    actorName,
    action,
    entityType,
    entityId,
    metadata
  });
}
