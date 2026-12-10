import { z } from "zod";

export const createSchema = z.strictObject({
  fixtureId: z.uuid().optional(),
  opponent: z.string().trim().min(1).max(200),
  summaryRef: z.string().trim().max(2000).optional(),
});
export const updateSchema = z.strictObject({
  fixtureId: z.uuid().optional(),
  opponent: z.string().trim().min(1).max(200).optional(),
  summaryRef: z.string().trim().max(2000).optional(),
});
export const listQuerySchema = z.object({
  fixtureId: z.uuid().optional(),
  search: z.string().trim().max(200).optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
