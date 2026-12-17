import { z } from "zod";

export const decisionSchema = z.object({
  decision: z.enum(["approved", "declined"], {
    message: "Decision must be approved or declined."
  }),
  note: z
    .string()
    .trim()
    .max(500, "Decision note cannot exceed 500 characters.")
    .optional()
    .default("")
});
