import { z } from "zod";

export const createSchema = z.strictObject({
  name: z.string().trim().min(1).max(200),
  setPieceType: z.string().trim().max(2000).optional(),
  diagramRef: z.string().trim().max(2000).optional(),
});
export const updateSchema = z.strictObject({
  name: z.string().trim().min(1).max(200).optional(),
  setPieceType: z.string().trim().max(2000).optional(),
  diagramRef: z.string().trim().max(2000).optional(),
});
export const listQuerySchema = z.object({
  setPieceType: z.string().trim().max(200).optional(),
  search: z.string().trim().max(200).optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
