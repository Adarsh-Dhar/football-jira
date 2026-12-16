import { z } from "zod";

export const createSchema = z.strictObject({
  competition: z.string().trim().min(1).max(200),
  ruleKey: z.string().trim().min(1).max(200),
  version: z.string().trim().min(1).max(200),
  ruleData: z.record(z.string(), z.unknown()).optional(),
});
export const updateSchema = createSchema.partial().extend({
  status: z.enum(["draft", "active", "superseded"]).optional(),
});
export const listQuerySchema = z.object({
  status: z.enum(["draft", "active", "superseded"]).optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
