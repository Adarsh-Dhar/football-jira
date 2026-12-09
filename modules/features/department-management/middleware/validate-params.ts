import type {
  NextFunction,
  Request,
  Response,
} from "express";

import type { z } from "zod";

import { HttpError } from "../errors/app-error.ts";

/**
 * Validates req.params against a Zod schema so route
 * parameters are guaranteed well-formed before reaching
 * controllers (e.g. non-empty IDs).
 */
export function validateParams<T extends z.ZodTypeAny>(
  schema: T,
) {
  return (
    req: Request,
    _res: Response,
    next: NextFunction,
  ): void => {
    const result = schema.safeParse(req.params);

    if (!result.success) {
      next(
        new HttpError(400, "Route parameter validation failed", {
          code: "validation_error",
          details: result.error.issues,
        }),
      );
      return;
    }

    req.params = result.data as Request["params"];
    next();
  };
}
