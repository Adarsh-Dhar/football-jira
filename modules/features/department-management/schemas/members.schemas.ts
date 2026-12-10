import { z } from "zod";

const memberStatus = z.enum(["active", "ended"]);

export const createSchema = z.strictObject({
  departmentId: z.uuid(),
  personId: z.uuid(),
  roleTitle: z.string().trim().max(2000).optional(),
});
export const updateSchema = z.strictObject({
  departmentId: z.uuid().optional(),
  personId: z.uuid().optional(),
  roleTitle: z.string().trim().max(2000).optional(),
  status: memberStatus.optional(),
});
export const listQuerySchema = z.object({
  status: memberStatus.optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
