import mongoose from "mongoose";

export const CHANGE_STATUSES = [
  "pending",
  "approved",
  "declined",
  "withdrawn"
];

const changeRequestSchema = new mongoose.Schema(
  {
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      required: true,
      index: true
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 120
    },
    description: {
      type: String,
      required: true,
      trim: true,
      minlength: 5,
      maxlength: 2000
    },
    additionalMinutes: {
      type: Number,
      required: true,
      min: 1,
      max: 5256000,
      validate: Number.isInteger
    },
    additionalFeePaise: {
      type: Number,
      required: true,
      min: 0,
      max: 10000000000000,
      validate: Number.isInteger
    },
    status: {
      type: String,
      enum: CHANGE_STATUSES,
      default: "pending",
      index: true
    },
    decisionNote: {
      type: String,
      default: "",
      maxlength: 500
    },
    decidedAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true,
    versionKey: false
  }
);

changeRequestSchema.index({ project: 1, createdAt: -1 });
changeRequestSchema.index({ project: 1, status: 1 });

export const ChangeRequest = mongoose.model("ChangeRequest", changeRequestSchema);
