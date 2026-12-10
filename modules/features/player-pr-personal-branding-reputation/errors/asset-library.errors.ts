import { pprError } from "./error-factory.ts";
import { PPR_ERROR_CODES } from "./error-codes.ts";

export function assetLibraryNotFound(asset_libraryId: string) {
  return pprError({
    code: PPR_ERROR_CODES.ASSET_LIBRARY_NOT_FOUND,
    details: { asset_libraryId },
  });
}

export function assetLibraryInvalidTransition(
  details?: Record<string, unknown>,
) {
  return pprError({
    code: PPR_ERROR_CODES.ASSET_LIBRARY_INVALID_TRANSITION,
    details,
  });
}
