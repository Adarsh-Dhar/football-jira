import { z } from "zod";

export const searchQuerySchema = z.object({
  search: z.string().trim().min(1).max(200),
  position: z.string().trim().min(1).max(100).optional(),
  nationality: z.string().trim().min(1).max(100).optional(),
  league: z.string().trim().min(1).max(200).optional(),
  team: z.string().trim().min(1).max(200).optional(),
  season: z.string().trim().min(4).max(20).optional(),
  page: z.coerce.number().int().positive().default(1),
});

export const providerPlayerParamsSchema = z.object({
  providerPlayerId: z.string().trim().min(1).max(100),
});

export const statisticsQuerySchema = z.object({
  league: z.coerce.number().int().positive().optional(),
  season: z.coerce.number().int().min(1990).max(2100).optional(),
});

export const importExternalSchema = z.strictObject({
  providerPlayerId: z.string().trim().min(1).max(100),
  provider: z.string().trim().min(1).max(50).default("api-football"),
});
