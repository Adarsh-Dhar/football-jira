import { z } from "zod";

export const createSchema = z.strictObject({
  title: z.string().trim().min(1).max(200),
  context: z.string().trim().max(2000).optional(),
  decidedOn: z.iso.date().optional(),
  decisionMakerId: z.uuid().optional(),
});
export const updateSchema = createSchema.partial();
export const listQuerySchema = z.object({
  status: z.enum(["proposed", "approved", "rejected", "superseded"]).optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
