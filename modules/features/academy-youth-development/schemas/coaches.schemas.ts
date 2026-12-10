import { z } from "zod";

import {
  idParamsSchema,
  isoDateSchema,
  paginationQuerySchema,
} from "./common.schemas.ts";

export const createCoachSchema = z.object({
  firstName: z.string().min(1).max(100),
  lastName: z.string().min(1).max(100),
  role: z.string().max(100).optional(),
  email: z.email().optional(),
  phone: z.string().min(5).max(30).optional(),
  userId: z.uuid().optional(),
});

export const updateCoachSchema = createCoachSchema.partial();

export const addQualificationSchema = z.object({
  qualificationType: z.string().min(1).max(150),
  reference: z.string().max(150).optional(),
  issuedAt: isoDateSchema.optional(),
  expiresAt: isoDateSchema.optional(),
});

export const updateQualificationSchema =
  addQualificationSchema.partial().extend({
    verified: z.boolean().optional(),
    verifiedAt: isoDateSchema.optional(),
  });

export const listCoachesQuerySchema = paginationQuerySchema;

export const coachIdParamsSchema = idParamsSchema("coachId");

export const qualificationParamsSchema = z.object({
  coachId: z.string().min(1).max(128),
  qualificationId: z.string().min(1).max(128),
});
