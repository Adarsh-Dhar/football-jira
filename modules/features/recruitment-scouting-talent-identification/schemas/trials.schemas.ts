import { z } from "zod";

export const createSchema = z.strictObject({
  title: z.string().trim().min(1).max(200),
  targetId: z.uuid().optional(),
  startsOn: z.iso.date().optional(),
  endsOn: z.iso.date().optional(),
});
export const updateSchema = createSchema.partial().extend({
  status: z.enum(["planned", "active", "completed"]).optional(),
});
export const listQuerySchema = z.object({
  status: z.enum(["planned", "active", "completed"]).optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
