import { z } from "zod";

export const createSchema = z.strictObject({
  title: z.string().trim().min(1).max(200),
  dueOn: z.iso.date(),
});
export const updateSchema = createSchema.partial().extend({
  status: z.enum(["upcoming", "done", "missed"]).optional(),
});
export const listQuerySchema = z.object({
  status: z.enum(["upcoming", "done", "missed"]).optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
