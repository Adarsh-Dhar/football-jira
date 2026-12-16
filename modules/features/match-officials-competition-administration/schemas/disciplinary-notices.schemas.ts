import { z } from "zod";

export const createSchema = z.strictObject({
  playerId: z.uuid(),
  noticeRef: z.string().trim().min(1).max(200),
  issuedOn: z.iso.date().optional(),
});
export const updateSchema = createSchema.partial().extend({
  status: z.enum(["received", "acknowledged", "appealed", "closed"]).optional(),
});
export const listQuerySchema = z.object({
  status: z.enum(["received", "acknowledged", "appealed", "closed"]).optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
