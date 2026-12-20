import { z } from "zod";

const attributeKey = z
  .string()
  .trim()
  .min(1)
  .max(80)
  .regex(/^[a-z0-9_]+$/, "Use lower-case letters, numbers and underscores");

export const attributeSchema = z.strictObject({
  key: attributeKey,
  name: z.string().trim().min(1).max(120),
  category: z.string().trim().min(1).max(60).default("general"),
  description: z.string().trim().max(2000).optional(),
  weight: z.number().min(0).max(10).default(1),
  sortOrder: z.number().int().min(0).max(1000).optional(),
  required: z.boolean().default(false),
});

export const createSchema = z.strictObject({
  positionKey: attributeKey,
  name: z.string().trim().min(1).max(200),
  description: z.string().trim().max(2000).optional(),
  attributes: z.array(attributeSchema).min(1).max(100),
});

export const updateSchema = z.strictObject({
  name: z.string().trim().min(1).max(200).optional(),
  description: z.string().trim().max(2000).nullable().optional(),
  isActive: z.boolean().optional(),
  attributes: z.array(attributeSchema).min(1).max(100).optional(),
});

export const listQuerySchema = z.object({
  positionKey: attributeKey.optional(),
  activeOnly: z
    .enum(["true", "false"])
    .optional()
    .transform((v) => (v === undefined ? undefined : v === "true")),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});

export const idParamsSchema = z.object({ id: z.uuid() });

/** Position key used to pick the default template for a target. */
export const positionQuerySchema = z.object({
  position: z.string().trim().min(1).max(200).optional(),
});
