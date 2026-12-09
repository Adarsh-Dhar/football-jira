import { z } from "zod";

import {
  idParamsSchema,
  paginationQuerySchema,
} from "./common.schemas.ts";

export const safeguardingCategorySchema = z.enum([
  "abuse",
  "neglect",
  "bullying",
  "unsafe_practice",
  "welfare_concern",
  "other",
]);

export const safeguardingStatusSchema = z.enum([
  "open",
  "assigned",
  "under_investigation",
  "resolved",
  "closed",
]);

export const createSafeguardingReportSchema = z.object({
  category: safeguardingCategorySchema,
  description: z.string().min(1).max(10000),
  immediateRisk: z.boolean().optional(),
  subjectPlayerId: z.string().max(128).optional(),
  subjectStaffId: z.string().max(128).optional(),
  occurredAt: z.string().max(50).optional(),
});

export const updateCaseSchema = z.object({
  status: safeguardingStatusSchema.optional(),
  notes: z.string().max(5000).optional(),
});

export const assignCaseSchema = z.object({
  officerId: z.string().min(1).max(128),
});

export const recordCaseActionSchema = z.object({
  action: z.string().min(1).max(2000),
  notes: z.string().max(5000).optional(),
});

export const recordCaseReviewSchema = z.object({
  outcome: z.string().min(1).max(2000),
  notes: z.string().max(5000).optional(),
});

export const listCasesQuerySchema =
  paginationQuerySchema.extend({
    status: safeguardingStatusSchema.optional(),
    category: safeguardingCategorySchema.optional(),
  });

export const caseIdParamsSchema =
  idParamsSchema("caseId");

export const caseActionParamsSchema = z.object({
  caseId: z.string().min(1).max(128),
  actionId: z.string().min(1).max(128),
});
