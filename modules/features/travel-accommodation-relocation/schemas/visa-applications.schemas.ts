import { z } from "zod";

export const createSchema = z.strictObject({
  personId: z.uuid(),
  visaType: z.string().trim().min(1).max(200),
  submittedOn: z.iso.date().optional(),
  decisionOn: z.iso.date().optional(),
});
export const updateSchema = createSchema.partial().extend({
  status: z.enum(["draft", "submitted", "approved", "rejected"]).optional(),
});
export const listQuerySchema = z.object({
  status: z.enum(["draft", "submitted", "approved", "rejected"]).optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
