import { z } from "zod";

export const createSchema = z.strictObject({
  title: z.string().trim().min(1).max(200),
  scoutId: z.uuid().optional(),
  targetId: z.uuid().optional(),
  fixtureId: z.uuid().optional(),
  dueOn: z.iso.date().optional(),
  observationNote: z.string().max(10000).optional(),
});
export const updateSchema = createSchema.partial().extend({
  status: z.enum(["assigned", "in_progress", "completed", "cancelled"]).optional(),
});
export const listQuerySchema = z.object({
  status: z.enum(["assigned", "in_progress", "completed", "cancelled"]).optional(),
  targetId: z.uuid().optional(),
  mine: z
    .enum(["true", "false"])
    .optional()
    .transform((v) => v === "true"),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
export const issueKeyParamsSchema = z.object({
  issueKey: z.string().trim().regex(/^[A-Z][A-Z0-9]+-\d+$/),
});
export const jiraLinkSchema = z.strictObject({
  issueKey: z.string().trim().regex(/^[A-Z][A-Z0-9]+-\d+$/),
  issueId: z.string().trim().max(64).optional(),
});
