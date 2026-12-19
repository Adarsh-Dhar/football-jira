import { z } from "zod";

export const createSchema = z.strictObject({
  title: z.string().trim().min(1).max(200),
  sourceModule: z.string().trim().min(1).max(200),
  sourceRef: z.string().trim().max(2000).optional(),
  sourceEntityId: z.string().trim().max(200).optional(),
  changeType: z.string().trim().min(1).max(200),
  details: z.record(z.string(), z.unknown()).optional(),
  occurredAt: z.iso.datetime({ offset: true }).optional(),
});
export const updateSchema = createSchema.partial().extend({
  status: z.enum(["detected", "analysed", "actioned", "closed"]).optional(),
});
export const listQuerySchema = z.object({
  status: z.enum(["detected", "analysed", "actioned", "closed"]).optional(),
  changeType: z.string().trim().max(200).optional(),
  sourceModule: z.string().trim().max(200).optional(),
  sourceEntityId: z.string().trim().max(200).optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
