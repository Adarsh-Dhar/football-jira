import type {
  NextFunction,
  Request,
  Response,
} from "express";

import type { z } from "zod";

import { HttpError } from "../errors/app-error.ts";

/**
 * Validates req.body against a Zod schema. On success the
 * parsed (stripped/coerced) value replaces req.body.
 */
export function validateBody<T extends z.ZodTypeAny>(
  schema: T,
) {
  return (
    req: Request,
    _res: Response,
    next: NextFunction,
  ): void => {
    const result = schema.safeParse(req.body);

    if (!result.success) {
      next(
        new HttpError(400, "Request body validation failed", {
          code: "validation_error",
          details: result.error.issues,
        }),
      );
      return;
    }

    req.body = result.data;
    next();
  };
}
