import { z } from "zod";

const VIDEO_SESSION_STATUS = z.enum(["planned", "held"]);

export const createSchema = z.strictObject({
  title: z.string().trim().min(1).max(200),
  scheduledAt: z.iso.datetime({ offset: true }).optional(),
  audience: z.string().trim().max(2000).optional(),
});
export const updateSchema = z.strictObject({
  title: z.string().trim().min(1).max(200).optional(),
  scheduledAt: z.iso.datetime({ offset: true }).nullable().optional(),
  audience: z.string().trim().max(2000).nullable().optional(),
  status: VIDEO_SESSION_STATUS.optional(),
});
export const listQuerySchema = z.object({
  status: VIDEO_SESSION_STATUS.optional(),
  search: z.string().trim().max(200).optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
