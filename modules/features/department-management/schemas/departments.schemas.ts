import { z } from "zod";

const departmentStatus = z.enum(["active", "archived"]);

export const createSchema = z.strictObject({
  name: z.string().trim().min(1).max(200),
  code: z.string().trim().min(1).max(200),
  headId: z.uuid().optional(),
  parentId: z.uuid().optional(),
});
export const updateSchema = z.strictObject({
  name: z.string().trim().min(1).max(200).optional(),
  code: z.string().trim().min(1).max(200).optional(),
  headId: z.uuid().nullable().optional(),
  parentId: z.uuid().nullable().optional(),
  status: departmentStatus.optional(),
});
export const listQuerySchema = z.object({
  status: departmentStatus.optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
