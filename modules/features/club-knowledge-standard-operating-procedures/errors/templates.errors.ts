import { sopError } from "./error-factory.ts";
import { SOP_ERROR_CODES } from "./error-codes.ts";

export function templatesNotFound(templatesId: string) {
  return sopError({
    code: SOP_ERROR_CODES.TEMPLATES_NOT_FOUND,
    details: { templatesId },
  });
}

export function templatesInvalidTransition(
  details?: Record<string, unknown>,
) {
  return sopError({
    code: SOP_ERROR_CODES.TEMPLATES_INVALID_TRANSITION,
    details,
  });
}
