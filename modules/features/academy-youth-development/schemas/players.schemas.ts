import { z } from "zod";

import {
  idParamsSchema,
  isoDateSchema,
  paginationQuerySchema,
} from "./common.schemas.ts";

export const playerStatusSchema = z.enum([
  "active",
  "inactive",
  "trial",
  "withdrawn",
  "graduated",
]);

export const createPlayerSchema = z.object({
  firstName: z.string().min(1).max(100),
  lastName: z.string().min(1).max(100),
  dateOfBirth: isoDateSchema,
  gender: z.enum(["male", "female", "other"]).optional(),
  status: playerStatusSchema.optional(),
  teamId: z.string().min(1).max(128).optional(),
});

export const updatePlayerSchema =
  createPlayerSchema.partial();

export const updatePlayerStatusSchema = z.object({
  status: playerStatusSchema,
  reason: z.string().max(500).optional(),
});

export const listPlayersQuerySchema =
  paginationQuerySchema.extend({
    teamId: z.string().max(128).optional(),
    status: playerStatusSchema.optional(),
  });

export const playerIdParamsSchema =
  idParamsSchema("playerId");
