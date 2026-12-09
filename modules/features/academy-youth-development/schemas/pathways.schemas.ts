import { z } from "zod";

import {
  idParamsSchema,
  paginationQuerySchema,
} from "./common.schemas.ts";

export const createPathwaySchema = z.object({
  name: z.string().min(1).max(200),
  description: z.string().max(2000).optional(),
});

export const updatePathwaySchema =
  createPathwaySchema.partial();

export const createStageSchema = z.object({
  name: z.string().min(1).max(200),
  order: z.number().int().min(0),
  minAge: z.number().int().min(0).max(30).optional(),
  criteria: z.string().max(2000).optional(),
});

export const updateStageSchema = createStageSchema.partial();

export const requestTransitionSchema = z.object({
  playerId: z.string().min(1).max(128),
  toStageId: z.string().min(1).max(128),
  notes: z.string().max(1000).optional(),
});

export const transitionDecisionSchema = z.object({
  decision: z.enum(["approved", "rejected"]),
  notes: z.string().max(1000).optional(),
});

export const listPathwaysQuerySchema = paginationQuerySchema;

export const pathwayIdParamsSchema =
  idParamsSchema("pathwayId");

export const stageParamsSchema = z.object({
  pathwayId: z.string().min(1).max(128),
  stageId: z.string().min(1).max(128),
});

export const transitionParamsSchema = z.object({
  transitionId: z.string().min(1).max(128),
});

export const playerProgressionParamsSchema = z.object({
  playerId: z.string().min(1).max(128),
});
