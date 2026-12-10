import { z } from "zod";

export const createSchema = z.strictObject({
  name: z.string().trim().min(1).max(200),
  triggerEvent: z.string().trim().min(1).max(200),
  condition: z.record(z.string(), z.unknown()).optional(),
  actions: z.record(z.string(), z.unknown()).optional(),
});
export const updateSchema = createSchema.partial().extend({
  status: z.enum(["active", "disabled"]).optional(),
});
export const listQuerySchema = z.object({
  status: z.enum(["active", "disabled"]).optional(),
  triggerEvent: z.string().trim().max(200).optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
