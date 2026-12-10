import { kitError } from "./error-factory.ts";
import { KIT_ERROR_CODES } from "./error-codes.ts";

export function laundryBatchesNotFound(laundry_batchesId: string) {
  return kitError({
    code: KIT_ERROR_CODES.LAUNDRY_BATCHES_NOT_FOUND,
    details: { laundry_batchesId },
  });
}

export function laundryBatchesInvalidTransition(
  details?: Record<string, unknown>,
) {
  return kitError({
    code: KIT_ERROR_CODES.LAUNDRY_BATCHES_INVALID_TRANSITION,
    details,
  });
}
