import { z } from "zod";

export const createSchema = z.strictObject({
  title: z.string().trim().min(1).max(200),
  scoutId: z.uuid().optional(),
  targetId: z.uuid().optional(),
  fixtureId: z.uuid().optional(),
  dueOn: z.iso.date().optional(),
});
export const updateSchema = createSchema.partial().extend({
  status: z.enum(["assigned", "completed", "cancelled"]).optional(),
});
export const listQuerySchema = z.object({
  status: z.enum(["assigned", "completed", "cancelled"]).optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
