import { z } from "zod";

import {
  idParamsSchema,
  isoDateSchema,
} from "./common.schemas.ts";

export const agreementTypeSchema = z.enum([
  "player_contract",
  "guardian_agreement",
  "code_of_conduct",
  "medical_consent",
  "image_consent",
  "other",
]);

export const agreementStatusSchema = z.enum([
  "draft",
  "pending_approval",
  "approved",
  "rejected",
  "sent_for_signature",
  "signed",
  "terminated",
  "expired",
]);

export const createAgreementSchema = z.object({
  playerId: z.string().min(1).max(128).optional(),
  guardianId: z.string().min(1).max(128).optional(),
  type: agreementTypeSchema,
  title: z.string().min(1).max(200),
  terms: z.string().max(20000).optional(),
  startDate: isoDateSchema.optional(),
  endDate: isoDateSchema.optional(),
});

export const updateAgreementSchema =
  createAgreementSchema.partial();

export const approvalDecisionSchema = z.object({
  decision: z.enum(["approved", "rejected"]),
  notes: z.string().max(1000).optional(),
});

export const sendForSignatureSchema = z.object({
  signerName: z.string().min(1).max(200),
  signerEmail: z.email(),
});

export const terminateAgreementSchema = z.object({
  reason: z.string().min(1).max(1000),
  effectiveDate: isoDateSchema.optional(),
});

export const agreementIdParamsSchema =
  idParamsSchema("agreementId");
