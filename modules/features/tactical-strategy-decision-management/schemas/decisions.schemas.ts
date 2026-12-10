import { z } from "zod";

const DECISION_STATUS = z.enum([
  "proposed",
  "approved",
  "rejected",
  "superseded",
]);

export const createSchema = z.strictObject({
  title: z.string().trim().min(1).max(200),
  context: z.string().trim().max(2000).optional(),
  decidedOn: z.iso.date().optional(),
  decisionMakerId: z.uuid().optional(),
});
// Status changes go through the approve/reject endpoints only.
export const updateSchema = z.strictObject({
  title: z.string().trim().min(1).max(200).optional(),
  context: z.string().trim().max(2000).optional(),
  decidedOn: z.iso.date().optional(),
  decisionMakerId: z.uuid().optional(),
});
export const listQuerySchema = z.object({
  status: DECISION_STATUS.optional(),
  search: z.string().trim().max(200).optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
