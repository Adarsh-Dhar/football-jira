import { z } from "zod";

export const createSchema = z.strictObject({
  fixtureId: z.uuid().optional(),
  title: z.string().trim().min(1).max(200),
  items: z.record(z.string(), z.unknown()).optional(),
});
export const updateSchema = createSchema.partial().extend({
  status: z.enum(["open", "complete"]).optional(),
});
export const listQuerySchema = z.object({
  status: z.enum(["open", "complete"]).optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
