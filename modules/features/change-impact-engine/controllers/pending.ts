import type { RequestHandler } from "express";

import { HttpError } from "../errors/app-error.ts";

/**
 * Placeholder handler for endpoints whose service layer is
 * not implemented yet. Keeps routes fully wired (auth,
 * authorization, validation, audit) while returning 501.
 */
export function pending(label: string): RequestHandler {
  return () => {
    throw new HttpError(
      501,
      `${label} is not implemented yet`,
    );
  };
}
