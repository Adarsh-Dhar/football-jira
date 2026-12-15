import { z } from "zod";

export const listQuerySchema = z.object({
  matchweekId: z.uuid(),
});

export const upsertSchema = z.strictObject({
  matchweekId: z.uuid(),
  department: z.enum([
    "medical",
    "tactical",
    "travel",
    "security",
    "operations",
  ]),
  status: z.enum(["pending", "signed", "declined"]),
  notes: z.string().trim().max(2000).optional(),
});
