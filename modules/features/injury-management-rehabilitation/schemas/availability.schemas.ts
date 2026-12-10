import { z } from "zod";

export const createSchema = z.strictObject({
  playerId: z.uuid(),
  availabilityStatus: z.string().trim().min(1).max(200),
  effectiveFrom: z.iso.date().optional(),
  expectedReturnOn: z.iso.date().optional(),
});
export const updateSchema = createSchema.partial().extend({
  status: z.enum(["current", "superseded"]).optional(),
});
export const listQuerySchema = z.object({
  status: z.enum(["current", "superseded"]).optional(),
  playerId: z.uuid().optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
