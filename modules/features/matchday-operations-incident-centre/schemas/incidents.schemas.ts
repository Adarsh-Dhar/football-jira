import { z } from "zod";

export const createSchema = z.strictObject({
  title: z.string().trim().min(1).max(200),
  fixtureId: z.uuid().optional(),
  severity: z.string().max(10000).optional(),
  location: z.string().max(10000).optional(),
  occurredAt: z.iso.datetime().optional(),
});
export const updateSchema = createSchema.partial().extend({
  status: z.enum(["reported", "triaged", "resolved"]).optional(),
});
export const listQuerySchema = z.object({
  status: z.enum(["reported", "triaged", "resolved"]).optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
