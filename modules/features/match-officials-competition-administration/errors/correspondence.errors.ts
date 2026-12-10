import { compError } from "./error-factory.ts";
import { COMP_ERROR_CODES } from "./error-codes.ts";

export function correspondenceNotFound(correspondenceId: string) {
  return compError({
    code: COMP_ERROR_CODES.CORRESPONDENCE_NOT_FOUND,
    details: { correspondenceId },
  });
}
