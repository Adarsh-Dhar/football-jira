import { z } from "zod";

import {
  idParamsSchema,
  isoDateSchema,
  isoDateTimeSchema,
} from "./common.schemas.ts";

export const createDevelopmentPlanSchema = z.object({
  playerId: z.string().min(1).max(128),
  title: z.string().min(1).max(200),
  periodStart: isoDateSchema.optional(),
  periodEnd: isoDateSchema.optional(),
});

export const updateDevelopmentPlanSchema =
  createDevelopmentPlanSchema.partial().omit({
    playerId: true,
  });

export const goalCategorySchema = z.enum([
  "technical",
  "tactical",
  "physical",
  "mental",
  "education",
  "wellbeing",
]);

export const createGoalSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().max(1000).optional(),
  targetDate: isoDateSchema.optional(),
  metric: z.string().max(100).optional(),
  category: goalCategorySchema.optional(),
});

export const updateGoalSchema = createGoalSchema.partial();

export const completeGoalSchema = z.object({
  outcome: z.string().max(1000).optional(),
});

export const scheduleReviewSchema = z.object({
  scheduledAt: isoDateTimeSchema,
  notes: z.string().max(1000).optional(),
});

export const recordFeedbackSchema = z.object({
  note: z.string().min(1).max(2000),
  rating: z.number().int().min(1).max(5).optional(),
});

export const planIdParamsSchema =
  idParamsSchema("planId");

export const goalParamsSchema = z.object({
  planId: z.string().min(1).max(128),
  goalId: z.string().min(1).max(128),
});

export const planReviewParamsSchema = z.object({
  planId: z.string().min(1).max(128),
  reviewId: z.string().min(1).max(128),
});
