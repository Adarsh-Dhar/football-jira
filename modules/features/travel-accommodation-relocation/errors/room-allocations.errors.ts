import { accomError } from "./error-factory.ts";
import { ACCOM_ERROR_CODES } from "./error-codes.ts";

export function roomAllocationsNotFound(room_allocationsId: string) {
  return accomError({
    code: ACCOM_ERROR_CODES.ROOM_ALLOCATIONS_NOT_FOUND,
    details: { room_allocationsId },
  });
}
