import { z } from "zod";

export const createSchema = z.strictObject({
  itemId: z.uuid(),
  issuedToId: z.uuid(),
  issuedOn: z.iso.date().optional(),
});
export const updateSchema = createSchema.partial().extend({
  status: z.enum(["issued", "returned", "lost"]).optional(),
});
export const listQuerySchema = z.object({
  status: z.enum(["issued", "returned", "lost"]).optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
