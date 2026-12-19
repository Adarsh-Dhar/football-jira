import { z } from "zod";

export const createSchema = z.strictObject({
  assessmentId: z.uuid(),
  title: z.string().trim().min(1).max(200),
  ownerId: z.uuid().optional(),
  departmentKey: z.string().trim().min(1).max(100).optional(),
  dueOn: z.iso.date().optional(),
});
export const updateSchema = createSchema.partial().extend({
  jiraIssueKey: z
    .string()
    .regex(/^[A-Z][A-Z0-9]+-\d+$/)
    .optional(),
  jiraApprovalToken: z.uuid().optional(),
  status: z
    .enum(["open", "in_progress", "waiting", "done", "cancelled"])
    .optional(),
});
export const listQuerySchema = z.object({
  status: z
    .enum(["open", "in_progress", "waiting", "done", "cancelled"])
    .optional(),
  assessmentId: z.uuid().optional(),
  ownerId: z.uuid().optional(),
  sourceModule: z.string().trim().max(200).optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
