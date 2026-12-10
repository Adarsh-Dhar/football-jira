import { pprError } from "./error-factory.ts";
import { PPR_ERROR_CODES } from "./error-codes.ts";

export function imageRightsConsentsNotFound(image_rights_consentsId: string) {
  return pprError({
    code: PPR_ERROR_CODES.IMAGE_RIGHTS_CONSENTS_NOT_FOUND,
    details: { image_rights_consentsId },
  });
}

export function imageRightsConsentsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return pprError({
    code: PPR_ERROR_CODES.IMAGE_RIGHTS_CONSENTS_INVALID_TRANSITION,
    details,
  });
}
