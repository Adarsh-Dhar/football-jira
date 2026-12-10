import { z } from "zod";

const FORMATION_STATUS = z.enum(["active", "retired"]);

export const createSchema = z.strictObject({
  name: z.string().trim().min(1).max(200),
  structure: z.string().trim().max(2000).optional(),
});
export const updateSchema = z.strictObject({
  name: z.string().trim().min(1).max(200).optional(),
  structure: z.string().trim().max(2000).optional(),
  status: FORMATION_STATUS.optional(),
});
export const listQuerySchema = z.object({
  status: FORMATION_STATUS.optional(),
  search: z.string().trim().max(200).optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
