import { z } from "zod";

const rating = z.number().int().min(1).max(10);

// Position-specific evaluation: ratings keyed by the template's
// attribute keys. The template snapshot is stored server-side so a
// later template edit cannot rewrite a submitted report.
export const attributeRatingSchema = z.strictObject({
  key: z.string().trim().min(1).max(80),
  rating,
  comment: z.string().trim().max(2000).optional(),
});

// authorId is deliberately absent: the server stamps the author
// from the verified token, clients can never choose it.
export const createSchema = z.strictObject({
  title: z.string().trim().min(1).max(200),
  targetId: z.uuid().optional(),
  assignmentId: z.uuid().optional(),
  templateId: z.uuid().optional(),
  attributeRatings: z.array(attributeRatingSchema).max(100).optional(),
  technical: z.string().max(10000).optional(),
  tactical: z.string().max(10000).optional(),
  summary: z.string().max(10000).optional(),
  firstTouch: rating.optional(),
  passing: rating.optional(),
  dribbling: rating.optional(),
  finishing: rating.optional(),
  tacticalUnderstanding: rating.optional(),
  physical: rating.optional(),
  mental: rating.optional(),
  positionalSuitability: rating.optional(),
  potential: rating.optional(),
  strengths: z.string().max(10000).optional(),
  weaknesses: z.string().max(10000).optional(),
  matchEvidence: z.string().max(10000).optional(),
  recommendation: z.enum(["recommend", "monitor", "do_not_recommend"]).optional(),
  confidence: z.enum(["low", "medium", "high"]).optional(),
});
// No status field: submission only happens through POST /:id/submit
// so the server can enforce the required fields and lock the report.
export const updateSchema = createSchema.partial();
export const listQuerySchema = z.object({
  status: z.enum(["draft", "submitted"]).optional(),
  targetId: z.uuid().optional(),
  assignmentId: z.uuid().optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
