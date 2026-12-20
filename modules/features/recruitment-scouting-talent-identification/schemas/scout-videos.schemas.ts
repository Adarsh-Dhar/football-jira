import { z } from "zod";

const httpsUrl = z
  .string()
  .trim()
  .min(1)
  .max(2000)
  .refine((v) => {
    try {
      return new URL(v).protocol === "https:";
    } catch {
      return false;
    }
  }, "Video URL must be a valid HTTPS URL");

export const videoSourceSchema = z.enum([
  "external_link",
  "provider_embed",
  "upload_reference",
]);

export const createVideoSchema = z.strictObject({
  title: z.string().trim().min(1).max(300),
  videoSource: videoSourceSchema.default("external_link"),
  externalUrl: httpsUrl,
  provider: z.string().trim().max(100).optional(),
  providerFileId: z.string().trim().max(300).optional(),
  targetId: z.uuid().optional(),
  assignmentId: z.uuid().optional(),
  fixtureRef: z.string().trim().max(300).optional(),
  opponent: z.string().trim().max(200).optional(),
  competition: z.string().trim().max(200).optional(),
  matchDate: z.iso.date().optional(),
  durationMs: z.number().int().positive().max(86_400_000).optional(),
});

export const updateVideoSchema = createVideoSchema
  .partial()
  .extend({
    externalUrl: httpsUrl.optional(),
  });

export const listVideosQuerySchema = z.object({
  targetId: z.uuid().optional(),
  assignmentId: z.uuid().optional(),
  fixtureRef: z.string().trim().max(300).optional(),
  provider: z.string().trim().max(100).optional(),
  search: z.string().trim().max(200).optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});

export const idParamsSchema = z.object({ id: z.uuid() });
