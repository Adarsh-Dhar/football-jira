import { z } from "zod";

export const createSchema = z.strictObject({
  title: z.string().trim().min(1).max(200),
  position: z.string().max(10000).optional(),
  requirements: z.string().max(10000).optional(),
});
export const updateSchema = createSchema.partial().extend({
  status: z.enum(["open", "closed"]).optional(),
});
export const listQuerySchema = z.object({
  status: z.enum(["open", "closed"]).optional(),
  position: z.string().trim().min(1).max(100).optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });

export const memberParamsSchema = z.object({
  id: z.uuid(),
  targetId: z.uuid(),
});
export const addMemberSchema = z.strictObject({
  targetId: z.uuid(),
  note: z.string().trim().max(2000).optional(),
});
export const membersQuerySchema = z.object({
  position: z.string().trim().min(1).max(100).optional(),
});
// ?targetIds=<uuid>,<uuid>[,...] - 2 to 6 players. Omit to compare
// every member (the service enforces the same 2-6 bounds).
export const compareQuerySchema = z.object({
  targetIds: z
    .string()
    .transform((v) => v.split(",").map((x) => x.trim()).filter(Boolean))
    .pipe(z.array(z.uuid()).min(2).max(6))
    .optional(),
});
