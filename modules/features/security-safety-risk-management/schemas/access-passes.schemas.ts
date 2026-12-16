import { z } from "zod";

export const createSchema = z.strictObject({
  title: z.string().trim().min(1).max(200),
  holderId: z.uuid().optional(),
  area: z.string().max(10000).optional(),
  validFromAt: z.iso.datetime().optional(),
  validToAt: z.iso.datetime().optional(),
});
export const updateSchema = createSchema.partial().extend({
  status: z.enum(["requested", "approved", "revoked"]).optional(),
});
export const listQuerySchema = z.object({
  status: z.enum(["requested", "approved", "revoked"]).optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
