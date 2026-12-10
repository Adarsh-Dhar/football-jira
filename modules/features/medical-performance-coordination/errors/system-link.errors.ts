import { medpError } from "./error-factory.ts";
import { MEDP_ERROR_CODES } from "./error-codes.ts";

export function systemLinkNotFound(linkId: string) {
  return medpError({
    code: MEDP_ERROR_CODES.SYSTEM_LINK_NOT_FOUND,
    details: { linkId },
  });
}

export function systemLinkInvalidTransition(
  details?: Record<string, unknown>,
) {
  return medpError({
    code: MEDP_ERROR_CODES.SYSTEM_LINK_INVALID_TRANSITION,
    details,
  });
}

export function systemLinkDuplicate(
  details?: Record<string, unknown>,
) {
  return medpError({
    code: MEDP_ERROR_CODES.SYSTEM_LINK_DUPLICATE,
    details,
  });
}
