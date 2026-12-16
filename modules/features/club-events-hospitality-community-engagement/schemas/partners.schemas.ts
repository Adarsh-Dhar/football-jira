import { z } from "zod";

export const createSchema = z.strictObject({
  name: z.string().trim().min(1).max(200),
  partnerType: z.string().trim().max(2000).optional(),
  contactName: z.string().trim().max(2000).optional(),
  contactEmail: z.string().trim().max(2000).optional(),
});
export const updateSchema = createSchema.partial().extend({
  status: z.enum(["active", "inactive"]).optional(),
});
export const listQuerySchema = z.object({
  status: z.enum(["active", "inactive"]).optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
