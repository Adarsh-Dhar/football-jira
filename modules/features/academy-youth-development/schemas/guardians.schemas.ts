import { z } from "zod";

import {
  idParamsSchema,
  paginationQuerySchema,
} from "./common.schemas.ts";

export const guardianRelationshipSchema = z.enum([
  "parent",
  "legal_guardian",
  "grandparent",
  "sibling",
  "carer",
  "other",
]);

export const createGuardianSchema = z.object({
  firstName: z.string().min(1).max(100),
  lastName: z.string().min(1).max(100),
  email: z.email().optional(),
  phone: z.string().min(5).max(30).optional(),
  userId: z.uuid().optional(),
});

export const updateGuardianSchema =
  createGuardianSchema.partial();

export const linkGuardianSchema = z.object({
  playerId: z.string().min(1).max(128),
  relationship: guardianRelationshipSchema,
  contactPermissions: z
    .array(z.string().min(1).max(100))
    .optional(),
});

export const registerDeviceSchema = z.object({
  token: z.string().min(10).max(4096),
  platform: z.enum(["ios", "android", "web"]),
});

export const updateContactPreferencesSchema = z.object({
  contactPermissions: z.array(
    z.string().min(1).max(100),
  ),
});

export const listGuardiansQuerySchema =
  paginationQuerySchema;

export const guardianIdParamsSchema =
  idParamsSchema("guardianId");

export const guardianPlayerParamsSchema = z.object({
  guardianId: z.string().min(1).max(128),
  playerId: z.string().min(1).max(128),
});
