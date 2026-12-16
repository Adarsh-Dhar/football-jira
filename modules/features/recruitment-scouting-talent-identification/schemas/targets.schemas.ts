import { z } from "zod";

export const createSchema = z.strictObject({
  title: z.string().trim().min(1).max(200),
  position: z.string().max(10000).optional(),
  currentClub: z.string().max(10000).optional(),
  providerRef: z.string().max(10000).optional(),
});
export const updateSchema = createSchema.partial().extend({
  status: z.enum(["discovered", "monitoring", "shortlisted", "rejected", "signed"]).optional(),
});
export const listQuerySchema = z.object({
  status: z.enum(["discovered", "monitoring", "shortlisted", "rejected", "signed"]).optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });

export const linkPlayerSchema = z.strictObject({
  squadPlayerId: z.uuid(),
});
