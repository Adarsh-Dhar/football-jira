import { z } from "zod";

export const createSchema = z.strictObject({
  title: z.string().trim().min(1).max(200),
  playerId: z.uuid().optional(),
  otherClub: z.string().max(10000).optional(),
  direction: z.string().max(10000).optional(),
  windowId: z.uuid().optional(),
  transferFee: z.coerce.number().nonnegative().optional(),
  currency: z.string().trim().min(1).max(10).optional(),
  paymentTerms: z.string().max(10000).optional(),
  sellOnPercent: z.coerce.number().min(0).max(100).optional(),
  loanFee: z.coerce.number().nonnegative().optional(),
  wageContributionPercent: z.coerce.number().min(0).max(100).optional(),
  milestones: z.array(z.record(z.string(), z.unknown())).optional(),
});
export const updateSchema = createSchema.partial().extend({
  status: z.enum(["negotiating", "approved", "completed", "cancelled", "rejected"]).optional(),
});
export const listQuerySchema = z.object({
  status: z.enum(["negotiating", "approved", "completed", "cancelled", "rejected"]).optional(),
  search: z.string().trim().max(200).optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const rejectSchema = z.strictObject({
  reason: z.string().trim().min(1).max(2000),
});
export const idParamsSchema = z.object({ id: z.uuid() });

export const negotiationEntrySchema = z.strictObject({
  offer: z.record(z.string(), z.unknown()).optional(),
  notes: z.string().max(10000).optional(),
});
