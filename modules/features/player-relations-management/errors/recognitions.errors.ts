import { relError } from "./error-factory.ts";
import { REL_ERROR_CODES } from "./error-codes.ts";

export function recognitionsNotFound(recognitionsId: string) {
  return relError({
    code: REL_ERROR_CODES.RECOGNITIONS_NOT_FOUND,
    details: { recognitionsId },
  });
}
