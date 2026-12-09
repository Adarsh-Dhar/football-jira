import { z } from "zod";

export const createSchema = z.strictObject({
  fixtureId: z.uuid(),
  officialName: z.string().trim().min(1).max(200),
  role: z.string().trim().min(1).max(200),
});
export const updateSchema = createSchema.partial();
export const listQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
