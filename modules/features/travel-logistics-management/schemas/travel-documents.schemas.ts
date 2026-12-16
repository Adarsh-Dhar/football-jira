import { z } from "zod";

export const createSchema = z.strictObject({
  tripId: z.uuid(),
  personId: z.uuid(),
  docType: z.string().trim().min(1).max(200),
  expiresOn: z.iso.date().optional(),
});
export const updateSchema = createSchema.partial().extend({
  status: z.enum(["pending", "verified", "missing"]).optional(),
});
export const listQuerySchema = z.object({
  status: z.enum(["pending", "verified", "missing"]).optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
