import { z } from "zod";

// Manager links an existing staff record to a user account.
export const linkSchema = z.strictObject({
  staffId: z.uuid(),
  userId: z.uuid(),
});

// A scout links their own login to their staff record.
export const meLinkSchema = z.strictObject({
  staffId: z.uuid(),
});

export const listQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
