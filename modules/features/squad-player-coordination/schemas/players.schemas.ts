import { z } from "zod";

export const createSchema = z.strictObject({
  fullName: z.string().trim().min(1).max(200),
  squadNumber: z.number().int().optional(),
  position: z.string().trim().max(2000).optional(),
  dateOfBirth: z.iso.date().optional(),
  nationality: z.string().trim().max(2000).optional(),
});
export const updateSchema = createSchema.partial().extend({
  status: z.enum(["active", "on_loan", "inactive", "departed"]).optional(),
});
export const listQuerySchema = z.object({
  status: z.enum(["active", "on_loan", "inactive", "departed"]).optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
