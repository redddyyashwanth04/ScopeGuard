import { z } from "zod";

const projectFields = {
  title: z
    .string()
    .trim()
    .min(2, "Project title must be at least 2 characters.")
    .max(120, "Project title cannot exceed 120 characters."),
  clientName: z
    .string()
    .trim()
    .min(2, "Client name must be at least 2 characters.")
    .max(100, "Client name cannot exceed 100 characters."),
  scopeSummary: z
    .string()
    .trim()
    .min(10, "Describe the agreed scope in at least 10 characters.")
    .max(3000, "Scope summary cannot exceed 3,000 characters."),
  originalMinutes: z
    .number()
    .int("Hours must resolve to whole minutes.")
    .min(15, "Original estimate must be at least 15 minutes.")
    .max(5256000, "Original estimate is too large."),
  originalFeePaise: z
    .number()
    .int("Fee must resolve to whole paise.")
    .min(0, "Original fee cannot be negative.")
    .max(10000000000000, "Original fee is too large.")
};

export const createProjectSchema = z.object(projectFields);

export const updateProjectSchema = z
  .object(projectFields)
  .partial()
  .refine((value) => Object.keys(value).length > 0, {
    message: "Provide at least one field to update."
  });
