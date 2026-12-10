import { z } from "zod";

export const createSchema = z.strictObject({
  suspensionId: z.uuid(),
  deadlineOn: z.iso.date().optional(),
  filedOn: z.iso.date().optional(),
});
export const updateSchema = createSchema.partial().extend({
  status: z.enum(["open", "upheld", "rejected"]).optional(),
});
export const listQuerySchema = z.object({
  status: z.enum(["open", "upheld", "rejected"]).optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
