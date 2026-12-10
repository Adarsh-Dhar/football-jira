import { z } from "zod";

const requestStatus = z.enum([
  "open",
  "accepted",
  "completed",
  "declined",
]);

export const createSchema = z.strictObject({
  fromDepartmentId: z.uuid(),
  toDepartmentId: z.uuid(),
  title: z.string().trim().min(1).max(200),
  dueOn: z.iso.date().optional(),
});
export const updateSchema = z.strictObject({
  fromDepartmentId: z.uuid().optional(),
  toDepartmentId: z.uuid().optional(),
  title: z.string().trim().min(1).max(200).optional(),
  dueOn: z.iso.date().nullable().optional(),
  status: requestStatus.optional(),
});
export const listQuerySchema = z.object({
  status: requestStatus.optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
