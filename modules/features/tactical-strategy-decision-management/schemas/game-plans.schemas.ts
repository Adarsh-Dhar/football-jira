import { z } from "zod";

const GAME_PLAN_STATUS = z.enum(["draft", "approved", "archived"]);

export const createSchema = z.strictObject({
  fixtureId: z.uuid().optional(),
  title: z.string().trim().min(1).max(200),
  formation: z.string().trim().max(2000).optional(),
});
export const updateSchema = z.strictObject({
  fixtureId: z.uuid().optional(),
  title: z.string().trim().min(1).max(200).optional(),
  formation: z.string().trim().max(2000).optional(),
  status: GAME_PLAN_STATUS.optional(),
});
export const listQuerySchema = z.object({
  status: GAME_PLAN_STATUS.optional(),
  fixtureId: z.uuid().optional(),
  search: z.string().trim().max(200).optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
