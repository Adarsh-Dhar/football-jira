import { z } from "zod";

const ATTENDANCE_STATUS_VALUES = [
  "expected",
  "present",
  "absent",
  "late",
  "excused",
] as const;

export const createSchema = z.strictObject({
  sessionId: z.uuid(),
  playerId: z.uuid(),
  status: z.enum(ATTENDANCE_STATUS_VALUES).optional(),
  note: z.string().trim().max(2000).optional(),
});

// Bulk register: one session, many player records. The service
// writes every row inside a single transaction - either all
// attendance records are saved or none are.
export const bulkCreateSchema = z.strictObject({
  sessionId: z.uuid(),
  records: z
    .array(
      z.strictObject({
        playerId: z.uuid(),
        status: z.enum(ATTENDANCE_STATUS_VALUES).optional(),
        note: z.string().trim().max(2000).optional(),
      }),
    )
    .min(1)
    .max(200),
});

export const updateSchema = createSchema.partial();
export const listQuerySchema = z.object({
  status: z.enum(ATTENDANCE_STATUS_VALUES).optional(),
  sessionId: z.uuid().optional(),
  playerId: z.uuid().optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export const idParamsSchema = z.object({ id: z.uuid() });
