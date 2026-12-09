import { z } from "zod";

export const idSchema = z.string().min(1).max(128);

export const isoDateSchema = z.iso.date();

export const isoDateTimeSchema = z.iso.datetime({
  offset: true,
});

export function idParamsSchema(key: string) {
  return z.object({ [key]: idSchema });
}

export const paginationQuerySchema = z.looseObject({
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(200)
    .optional(),
  search: z.string().max(200).optional(),
});

export const dateRangeQuerySchema = z.looseObject({
  from: isoDateSchema.optional(),
  to: isoDateSchema.optional(),
});
