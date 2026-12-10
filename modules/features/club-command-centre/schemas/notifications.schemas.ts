import { z } from "zod";

export const createSchema = z.strictObject({
  title: z.string().trim().min(1).max(200),
  body: z.string().trim().max(2000).optional(),
  recipientId: z.uuid().optional(),
  severity: z.string().trim().max(2000).optional(),
});
export const updateSchema = createSchema.partial().extend({
  status: z.enum(["unread", "read", "dismissed"]).optional(),
});
export const listQuerySchema = z.object({
  status: z.enum(["unread", "read", "dismissed"]).optional(),
  severity: z.enum(["info", "warning", "critical"]).optional(),
  recipientId: z.uuid().optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
