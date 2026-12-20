import { z } from "zod";

export const eventTypeSchema = z
  .string()
  .trim()
  .min(1)
  .max(80)
  .regex(/^[a-z0-9_\- ]+$/i, "Use letters, numbers, spaces, - or _");

export const assessmentSchema = z.enum(["positive", "neutral", "negative"]);

export const matchPeriodSchema = z
  .string()
  .trim()
  .max(40)
  .regex(/^[a-zA-Z0-9+\- ]*$/, "Invalid match period")
  .optional();

export const createObservationSchema = z.strictObject({
  videoId: z.uuid(),
  targetId: z.uuid().optional(),
  assignmentId: z.uuid().optional(),
  reportId: z.uuid().optional(),
  timestampMs: z.number().int().min(0).max(86_400_000),
  matchPeriod: matchPeriodSchema,
  eventType: eventTypeSchema,
  assessment: assessmentSchema.default("neutral"),
  notes: z.string().trim().max(10000).optional(),
  tags: z.array(z.string().trim().min(1).max(60)).max(30).default([]),
});

export const updateObservationSchema = createObservationSchema.partial();

export const listObservationsQuerySchema = z.object({
  videoId: z.uuid().optional(),
  targetId: z.uuid().optional(),
  assignmentId: z.uuid().optional(),
  authorId: z.uuid().optional(),
  eventType: eventTypeSchema.optional(),
  assessment: assessmentSchema.optional(),
  fromMs: z.coerce.number().int().min(0).optional(),
  toMs: z.coerce.number().int().min(0).optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(200).default(50),
});

export const idParamsSchema = z.object({ id: z.uuid() });

// ------------------------------------------------------------- clips --

const clipBaseSchema = z.strictObject({
  videoId: z.uuid(),
  targetId: z.uuid().optional(),
  startMs: z.number().int().min(0).max(86_400_000),
  endMs: z.number().int().min(0).max(86_400_000),
  title: z.string().trim().min(1).max(300),
  eventCategory: z.string().trim().max(80).optional(),
  description: z.string().trim().max(10000).optional(),
});

export const createClipSchema = clipBaseSchema.refine(
  (v) => v.endMs > v.startMs,
  {
    message: "endMs must be greater than startMs",
    path: ["endMs"],
  },
);

export const updateClipSchema = clipBaseSchema.partial();

export const listClipsQuerySchema = z.object({
  videoId: z.uuid().optional(),
  targetId: z.uuid().optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});

export const clipParamsSchema = z.object({ clipId: z.uuid() });
