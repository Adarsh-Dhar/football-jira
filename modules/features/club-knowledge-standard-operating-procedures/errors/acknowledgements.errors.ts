import { sopError } from "./error-factory.ts";
import { SOP_ERROR_CODES } from "./error-codes.ts";

export function acknowledgementsNotFound(acknowledgementsId: string) {
  return sopError({
    code: SOP_ERROR_CODES.ACKNOWLEDGEMENTS_NOT_FOUND,
    details: { acknowledgementsId },
  });
}
