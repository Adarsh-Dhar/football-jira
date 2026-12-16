import { z } from "zod";

export const createSchema = z.strictObject({
  amount: z.number().positive(),
  currency: z.string().trim().regex(/^[A-Z]{3}$/).optional(),
  paidOn: z.iso.date().optional(),
  method: z.string().trim().min(1).max(50),
  reference: z.string().trim().max(200).optional(),
});

export const listQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});

export const expenseReportParamsSchema = z.object({ id: z.uuid() });
