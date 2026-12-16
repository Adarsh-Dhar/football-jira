import { z } from "zod";

export const createSchema = z.strictObject({
  label: z.string().trim().min(1).max(200),
  receivedOn: z.iso.date().optional(),
});
export const updateSchema = createSchema.partial().extend({
  status: z.enum(["received", "washing", "ready"]).optional(),
});
export const listQuerySchema = z.object({
  status: z.enum(["received", "washing", "ready"]).optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
