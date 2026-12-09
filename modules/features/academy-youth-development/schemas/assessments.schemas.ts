import { z } from "zod";

import {
  idParamsSchema,
  paginationQuerySchema,
} from "./common.schemas.ts";

export const assessmentCategorySchema = z.enum([
  "technical",
  "tactical",
  "physical",
  "psychological",
  "behavioural",
]);

export const assessmentTypeSchema = z.enum([
  "scheduled",
  "ad_hoc",
  "trial",
  "review",
]);

export const createAssessmentSchema = z.object({
  playerId: z.string().min(1).max(128),
  category: assessmentCategorySchema,
  type: assessmentTypeSchema.optional(),
  scores: z.record(z.string(), z.number()).optional(),
  observations: z.string().max(5000).optional(),
  assessedAt: z.string().min(1).optional(),
});

export const updateAssessmentSchema =
  createAssessmentSchema.partial().omit({
    playerId: true,
  });

export const createAssessmentTemplateSchema = z.object({
  name: z.string().min(1).max(200),
  category: assessmentCategorySchema,
  fields: z
    .array(
      z.object({
        key: z.string().min(1).max(100),
        label: z.string().min(1).max(200),
        type: z.enum(["number", "text", "scale"]),
      }),
    )
    .optional(),
});

export const compareAssessmentsQuerySchema =
  paginationQuerySchema.extend({
    category: assessmentCategorySchema.optional(),
    from: z.string().max(50).optional(),
    to: z.string().max(50).optional(),
  });

export const assessmentIdParamsSchema =
  idParamsSchema("assessmentId");

export const playerAssessmentParamsSchema = z.object({
  playerId: z.string().min(1).max(128),
  assessmentId: z.string().min(1).max(128),
});

export const templateIdParamsSchema =
  idParamsSchema("templateId");
