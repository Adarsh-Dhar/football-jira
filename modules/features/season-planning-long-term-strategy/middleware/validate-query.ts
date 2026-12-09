import type {
  NextFunction,
  Request,
  Response,
} from "express";

import type { z } from "zod";

import { HttpError } from "../errors/app-error.ts";

/**
 * Validates req.query against a Zod schema (pagination,
 * filters, date ranges, sort). Parsed value replaces
 * req.query.
 */
export function validateQuery<T extends z.ZodTypeAny>(
  schema: T,
) {
  return (
    req: Request,
    _res: Response,
    next: NextFunction,
  ): void => {
    const result = schema.safeParse(req.query);

    if (!result.success) {
      next(
        new HttpError(400, "Query parameter validation failed", {
          code: "validation_error",
          details: result.error.issues,
        }),
      );
      return;
    }

    // req.query is a getter-only accessor on the Express 5
    // request prototype, so define an own property instead of
    // assigning (assignment throws in strict mode).
    Object.defineProperty(req, "query", {
      value: result.data,
      writable: true,
      configurable: true,
    });
    next();
  };
}
