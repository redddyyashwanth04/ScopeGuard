import mongoose from "mongoose";

const auditEventSchema = new mongoose.Schema(
  {
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      required: true,
      index: true
    },
    actorType: {
      type: String,
      enum: ["freelancer", "client", "system"],
      required: true
    },
    actorName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100
    },
    action: {
      type: String,
      required: true,
      maxlength: 80
    },
    entityType: {
      type: String,
      enum: ["project", "change_request"],
      required: true
    },
    entityId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {}
    }
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    versionKey: false
  }
);

auditEventSchema.index({ project: 1, createdAt: -1 });

export const AuditEvent = mongoose.model("AuditEvent", auditEventSchema);
