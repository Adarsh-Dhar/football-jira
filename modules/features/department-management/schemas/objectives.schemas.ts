import { z } from "zod";

const objectiveStatus = z.enum([
  "open",
  "in_progress",
  "achieved",
  "dropped",
]);

export const createSchema = z.strictObject({
  departmentId: z.uuid(),
  title: z.string().trim().min(1).max(200),
  dueOn: z.iso.date().optional(),
});
export const updateSchema = z.strictObject({
  departmentId: z.uuid().optional(),
  title: z.string().trim().min(1).max(200).optional(),
  dueOn: z.iso.date().nullable().optional(),
  status: objectiveStatus.optional(),
});
export const listQuerySchema = z.object({
  status: objectiveStatus.optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
