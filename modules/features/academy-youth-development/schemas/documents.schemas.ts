import { z } from "zod";

import {
  idParamsSchema,
  isoDateSchema,
  paginationQuerySchema,
} from "./common.schemas.ts";

export const documentClassificationSchema = z.enum([
  "public",
  "internal",
  "confidential",
  "restricted",
]);

export const documentVerificationStatusSchema = z.enum([
  "pending",
  "verified",
  "rejected",
]);

export const registerDocumentSchema = z.object({
  playerId: z.string().max(128).optional(),
  guardianId: z.string().max(128).optional(),
  documentType: z.string().min(1).max(100),
  title: z.string().min(1).max(300),
  expiryDate: isoDateSchema.optional(),
  classification: documentClassificationSchema.optional(),
});

export const verifyDocumentSchema = z.object({
  decision: documentVerificationStatusSchema.extract([
    "verified",
    "rejected",
  ]),
  notes: z.string().max(1000).optional(),
});

export const recordExpirySchema = z.object({
  expiryDate: isoDateSchema,
});

export const listDocumentsQuerySchema =
  paginationQuerySchema.extend({
    playerId: z.string().max(128).optional(),
    documentType: z.string().max(100).optional(),
    verificationStatus:
      documentVerificationStatusSchema.optional(),
  });

export const documentIdParamsSchema =
  idParamsSchema("documentId");

export const playerDocumentsParamsSchema = z.object({
  playerId: z.string().min(1).max(128),
});
