import { z } from "zod";

export const createSchema = z.strictObject({
  decisionId: z.uuid(),
  option: z.string().trim().min(1).max(200),
  rationale: z.string().trim().max(2000).optional(),
});
export const updateSchema = z.strictObject({
  decisionId: z.uuid().optional(),
  option: z.string().trim().min(1).max(200).optional(),
  rationale: z.string().trim().max(2000).optional(),
});
export const listQuerySchema = z.object({
  decisionId: z.uuid().optional(),
  search: z.string().trim().max(200).optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
