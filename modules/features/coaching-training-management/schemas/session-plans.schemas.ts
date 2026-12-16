import { z } from "zod";

// Ordered drill entry inside a session plan. Each drill must
// reference a real entry in the club's drill library; the service
// validates drillId against coach_drills before persisting.
export const sessionPlanDrillSchema = z.strictObject({
  drillId: z.uuid(),
  order: z.number().int().positive(),
  durationMinutes: z.number().int().nonnegative().optional(),
  groupId: z.uuid().optional(),
  coachingNotes: z.string().trim().max(2000).optional(),
});

export const sessionPlanDrillsSchema = z
  .array(sessionPlanDrillSchema)
  .max(100)
  .superRefine((drills, ctx) => {
    const seen = new Set<string>();
    for (const drill of drills) {
      if (seen.has(drill.drillId)) {
        ctx.addIssue({
          code: "custom",
          message: `Duplicate drillId in session plan: ${drill.drillId}`,
        });
      }
      seen.add(drill.drillId);
    }
  });

export const createSchema = z.strictObject({
  sessionId: z.uuid(),
  objectives: z.string().trim().max(2000).optional(),
  drills: sessionPlanDrillsSchema.optional(),
});
export const updateSchema = createSchema.partial().extend({
  status: z.enum(["draft", "approved"]).optional(),
});
export const listQuerySchema = z.object({
  status: z.enum(["draft", "approved"]).optional(),
  sessionId: z.uuid().optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
