import mongoose from "mongoose";

export const PROJECT_STATUSES = ["draft", "active", "archived"];

const projectSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 120
    },
    clientName: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 100
    },
    scopeSummary: {
      type: String,
      required: true,
      trim: true,
      minlength: 10,
      maxlength: 3000
    },
    originalMinutes: {
      type: Number,
      required: true,
      min: 1,
      max: 5256000,
      validate: Number.isInteger
    },
    originalFeePaise: {
      type: Number,
      required: true,
      min: 0,
      max: 10000000000000,
      validate: Number.isInteger
    },
    status: {
      type: String,
      enum: PROJECT_STATUSES,
      default: "draft",
      index: true
    },
    shareEnabled: {
      type: Boolean,
      default: false
    },
    shareTokenHash: {
      type: String,
      default: null,
      select: false
    },
    shareCreatedAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true,
    versionKey: false
  }
);

projectSchema.index({ owner: 1, updatedAt: -1 });

export const Project = mongoose.model("Project", projectSchema);
