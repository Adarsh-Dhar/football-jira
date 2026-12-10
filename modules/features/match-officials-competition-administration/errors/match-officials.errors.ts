import { compError } from "./error-factory.ts";
import { COMP_ERROR_CODES } from "./error-codes.ts";

export function matchOfficialsNotFound(match_officialsId: string) {
  return compError({
    code: COMP_ERROR_CODES.MATCH_OFFICIALS_NOT_FOUND,
    details: { match_officialsId },
  });
}
