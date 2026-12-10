import { ethicsError } from "./error-factory.ts";
import { ETHICS_ERROR_CODES } from "./error-codes.ts";

export function acknowledgementsNotFound(acknowledgementsId: string) {
  return ethicsError({
    code: ETHICS_ERROR_CODES.ACKNOWLEDGEMENTS_NOT_FOUND,
    details: { acknowledgementsId },
  });
}
