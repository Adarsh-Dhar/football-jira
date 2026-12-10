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
