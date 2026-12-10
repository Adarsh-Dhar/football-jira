import { z } from "zod";

export const createSchema = z.strictObject({
  playerId: z.uuid(),
  occurredOn: z.iso.date(),
  location: z.string().trim().max(2000).optional(),
  classificationRef: z.string().trim().max(2000).optional(),
});
export const updateSchema = createSchema.partial().extend({
  status: z.enum(["reported", "assessing", "rehabilitating", "modified_training", "recovered"]).optional(),
});
export const listQuerySchema = z.object({
  status: z.enum(["reported", "assessing", "rehabilitating", "modified_training", "recovered"]).optional(),
  playerId: z.uuid().optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
