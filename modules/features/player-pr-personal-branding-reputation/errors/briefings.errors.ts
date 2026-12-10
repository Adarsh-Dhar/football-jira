import { pprError } from "./error-factory.ts";
import { PPR_ERROR_CODES } from "./error-codes.ts";

export function briefingsNotFound(briefingsId: string) {
  return pprError({
    code: PPR_ERROR_CODES.BRIEFINGS_NOT_FOUND,
    details: { briefingsId },
  });
}
