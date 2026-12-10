import { z } from "zod";

export const createSchema = z.strictObject({
  competitionId: z.uuid().optional(),
  opponent: z.string().trim().min(1).max(200),
  kickoffAt: z.iso.datetime({ offset: true }),
  venue: z.string().trim().max(2000).optional(),
  homeAway: z.string().trim().max(2000).optional(),
});
export const updateSchema = createSchema.partial().extend({
  status: z.enum(["scheduled", "postponed", "played", "cancelled"]).optional(),
});
export const listQuerySchema = z.object({
  status: z.enum(["scheduled", "postponed", "played", "cancelled"]).optional(),
  competitionId: z.uuid().optional(),
  from: z.iso.datetime({ offset: true }).optional(),
  to: z.iso.datetime({ offset: true }).optional(),
  search: z.string().trim().max(200).optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
