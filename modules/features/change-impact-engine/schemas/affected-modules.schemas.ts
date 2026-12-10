import { z } from "zod";

export const createSchema = z.strictObject({
  assessmentId: z.uuid(),
  moduleKey: z.string().trim().min(1).max(200),
  impactDescription: z.string().trim().max(2000).optional(),
  requiredAction: z.string().trim().max(2000).optional(),
});
export const updateSchema = createSchema.partial().extend({
  status: z.enum(["pending", "acknowledged", "resolved"]).optional(),
});
export const listQuerySchema = z.object({
  status: z.enum(["pending", "acknowledged", "resolved"]).optional(),
  assessmentId: z.uuid().optional(),
  moduleKey: z.string().trim().max(200).optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
