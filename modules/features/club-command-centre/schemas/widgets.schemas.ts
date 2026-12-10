import { z } from "zod";

export const createSchema = z.strictObject({
  title: z.string().trim().min(1).max(200),
  widgetType: z.string().trim().min(1).max(200),
  config: z.record(z.string(), z.unknown()).optional(),
  ownerId: z.uuid().optional(),
});
export const updateSchema = createSchema.partial().extend({
  status: z.enum(["active", "disabled"]).optional(),
});
export const listQuerySchema = z.object({
  status: z.enum(["active", "disabled"]).optional(),
  widgetType: z.string().trim().min(1).max(200).optional(),
  ownerId: z.uuid().optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
