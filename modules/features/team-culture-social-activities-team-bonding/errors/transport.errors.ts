import { cultureError } from "./error-factory.ts";
import { CULTURE_ERROR_CODES } from "./error-codes.ts";

export function transportNotFound(transportId: string) {
  return cultureError({
    code: CULTURE_ERROR_CODES.TRANSPORT_NOT_FOUND,
    details: { transportId },
  });
}
