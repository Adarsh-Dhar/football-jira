import { z } from "zod";

export const createSchema = z.strictObject({
  title: z.string().trim().min(1).max(200),
  sessionDate: z.iso.date(),
  startTime: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  location: z.string().trim().max(2000).optional(),
  focus: z.string().trim().max(2000).optional(),
});
export const updateSchema = createSchema.partial().extend({
  status: z.enum(["planned", "completed", "cancelled"]).optional(),
});
export const listQuerySchema = z.object({
  status: z.enum(["planned", "completed", "cancelled"]).optional(),
  from: z.iso.date().optional(),
  to: z.iso.date().optional(),
  sort: z.enum(["asc", "desc"]).default("desc"),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
