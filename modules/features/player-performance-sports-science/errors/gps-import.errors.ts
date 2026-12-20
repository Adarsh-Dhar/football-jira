import { perfError } from "./error-factory.ts";
import { PERF_ERROR_CODES } from "./error-codes.ts";

export function gpsImportNotFound(gpsImportId: string) {
  return perfError({
    code: PERF_ERROR_CODES.GPS_IMPORT_NOT_FOUND,
    details: { gpsImportId },
  });
}

export function gpsImportInvalidTransition(
  details?: Record<string, unknown>,
) {
  return perfError({
    code: PERF_ERROR_CODES.GPS_IMPORT_INVALID_TRANSITION,
    details,
  });
}

export function csvColumnProfileNotFound(profileId: string) {
  return perfError({
    code: PERF_ERROR_CODES.CSV_COLUMN_PROFILE_NOT_FOUND,
    details: { profileId },
  });
}
