import { medpError } from "./error-factory.ts";
import { MEDP_ERROR_CODES } from "./error-codes.ts";

export function staffRosterNotFound(entryId: string) {
  return medpError({
    code: MEDP_ERROR_CODES.STAFF_ROSTER_NOT_FOUND,
    details: { entryId },
  });
}
