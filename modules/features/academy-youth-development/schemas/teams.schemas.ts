import { z } from "zod";

import {
  idParamsSchema,
  paginationQuerySchema,
} from "./common.schemas.ts";

export const squadCategorySchema = z.enum([
  "first_team",
  "development",
  "academy",
  "junior",
]);

export const createTeamSchema = z.object({
  name: z.string().min(1).max(150),
  ageGroup: z.string().min(1).max(50),
  season: z.string().max(50).optional(),
  category: squadCategorySchema.optional(),
});

export const updateTeamSchema = createTeamSchema.partial();

export const assignPlayerSchema = z.object({
  playerId: z.string().min(1).max(128),
  squadCategory: squadCategorySchema.optional(),
});

export const assignCoachSchema = z.object({
  coachId: z.string().min(1).max(128),
  role: z.string().max(100).optional(),
});

export const listTeamsQuerySchema =
  paginationQuerySchema.extend({
    ageGroup: z.string().max(50).optional(),
    category: squadCategorySchema.optional(),
    season: z.string().max(50).optional(),
  });

export const teamIdParamsSchema = idParamsSchema("teamId");

export const teamMemberParamsSchema = z.object({
  teamId: z.string().min(1).max(128),
  playerId: z.string().min(1).max(128),
});

export const teamCoachParamsSchema = z.object({
  teamId: z.string().min(1).max(128),
  coachId: z.string().min(1).max(128),
});
