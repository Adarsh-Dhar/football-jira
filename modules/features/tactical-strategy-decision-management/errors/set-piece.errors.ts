import { tactError } from "./error-factory.ts";
import { TACT_ERROR_CODES } from "./error-codes.ts";

export function setPieceNotFound(setPieceId: string) {
  return tactError({
    code: TACT_ERROR_CODES.SET_PIECE_NOT_FOUND,
    details: { setPieceId },
  });
}
