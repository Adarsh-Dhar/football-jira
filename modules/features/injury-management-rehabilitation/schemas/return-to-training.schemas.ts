import { z } from "zod";

export const createSchema = z.strictObject({
  injuryId: z.uuid(),
  stage: z.string().trim().min(1).max(200),
  plannedOn: z.iso.date().optional(),
});
export const updateSchema = createSchema.partial().extend({
  status: z.enum(["planned", "in_progress", "completed"]).optional(),
});
export const listQuerySchema = z.object({
  status: z.enum(["planned", "in_progress", "completed"]).optional(),
  injuryId: z.uuid().optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
