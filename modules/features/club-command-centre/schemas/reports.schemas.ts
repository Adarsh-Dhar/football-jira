import { z } from "zod";

export const createSchema = z.strictObject({
  title: z.string().trim().min(1).max(200),
  reportType: z.string().trim().min(1).max(200),
  periodStart: z.iso.date().optional(),
  periodEnd: z.iso.date().optional(),
  parameters: z.record(z.string(), z.unknown()).optional(),
});
export const updateSchema = createSchema.partial().extend({
  status: z.enum(["requested", "generated", "failed"]).optional(),
});
export const listQuerySchema = z.object({
  status: z.enum(["requested", "generated", "failed"]).optional(),
  reportType: z.string().trim().min(1).max(200).optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
