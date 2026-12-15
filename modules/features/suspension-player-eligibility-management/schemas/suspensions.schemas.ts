import { z } from "zod";

export const createSchema = z.strictObject({
  playerId: z.uuid(),
  competition: z.string().trim().min(1).max(200),
  competitionId: z.uuid().nullish(),
  reason: z.string().trim().min(1).max(200),
  matchesBanned: z.number().int(),
  startsOn: z.iso.date().nullish(),
  endsOn: z.iso.date().nullish(),
});
export const updateSchema = createSchema.partial().extend({
  status: z.enum(["pending", "active", "served", "overturned"]).optional(),
});
export const listQuerySchema = z.object({
  status: z.enum(["pending", "active", "served", "overturned"]).optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
