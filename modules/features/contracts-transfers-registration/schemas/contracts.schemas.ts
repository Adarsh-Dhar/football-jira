import { z } from "zod";

export const createSchema = z.strictObject({
  title: z.string().trim().min(1).max(200),
  playerId: z.uuid().optional(),
  startsOn: z.iso.date().optional(),
  expiresOn: z.iso.date().optional(),
  documentKey: z.string().max(10000).optional(),
  weeklySalary: z.coerce.number().nonnegative().optional(),
  currency: z.string().trim().min(1).max(10).optional(),
  signingBonus: z.coerce.number().nonnegative().optional(),
  performanceBonus: z.coerce.number().nonnegative().optional(),
  releaseClause: z.string().max(10000).optional(),
  agentId: z.uuid().optional(),
});
export const updateSchema = createSchema.partial().extend({
  status: z.enum(["draft", "approved", "active", "expired", "rejected"]).optional(),
});
export const listQuerySchema = z.object({
  status: z.enum(["draft", "approved", "active", "expired", "rejected"]).optional(),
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
