import { hrError } from "./error-factory.ts";
import { HR_ERROR_CODES } from "./error-codes.ts";

export function contractsNotFound(contractsId: string) {
  return hrError({
    code: HR_ERROR_CODES.CONTRACTS_NOT_FOUND,
    details: { contractsId },
  });
}

export function contractsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return hrError({
    code: HR_ERROR_CODES.CONTRACTS_INVALID_TRANSITION,
    details,
  });
}
