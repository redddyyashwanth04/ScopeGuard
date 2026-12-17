import { z } from "zod";

const changeFields = {
  title: z
    .string()
    .trim()
    .min(2, "Request title must be at least 2 characters.")
    .max(120, "Request title cannot exceed 120 characters."),
  description: z
    .string()
    .trim()
    .min(5, "Describe the requested change in at least 5 characters.")
    .max(2000, "Description cannot exceed 2,000 characters."),
  additionalMinutes: z
    .number()
    .int("Hours must resolve to whole minutes.")
    .min(1, "Additional time must be greater than zero.")
    .max(5256000, "Additional time is too large."),
  additionalFeePaise: z
    .number()
    .int("Fee must resolve to whole paise.")
    .min(0, "Additional fee cannot be negative.")
    .max(10000000000000, "Additional fee is too large.")
};

export const createChangeSchema = z.object(changeFields);

export const updateChangeSchema = z
  .object(changeFields)
  .partial()
  .refine((value) => Object.keys(value).length > 0, {
    message: "Provide at least one field to update."
  });
