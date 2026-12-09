import { z } from "zod";

import { isoDateSchema } from "./common.schemas.ts";

export const reportTypeSchema = z.enum([
  "overview",
  "players",
  "teams",
  "attendance",
  "development",
  "assessments",
  "trials",
  "registrations",
  "coaches",
  "progression",
]);

export const reportQuerySchema = z.looseObject({
  from: isoDateSchema.optional(),
  to: isoDateSchema.optional(),
  teamId: z.string().max(128).optional(),
  playerId: z.string().max(128).optional(),
  format: z.enum(["json", "csv"]).optional(),
});
