import { PPR_ERROR_CODES as CODES } from "./error-codes.ts";
import type { PprErrorCode } from "./error-codes.ts";

export interface ErrorCatalogueEntry {
  status: number;
  message: string;
}

/**
 * Default HTTP status and message for every stable error
 * code. Domain factories may override the message but should
 * keep the status unless there is a documented reason.
 */
export const ERROR_CATALOGUE: Record<
  PprErrorCode,
  ErrorCatalogueEntry
> = {
  [CODES.VALIDATION_ERROR]: {
    status: 400,
    message: "Request validation failed",
  },

  [CODES.AUTHENTICATION_REQUIRED]: {
    status: 401,
    message: "Authentication is required",
  },
  [CODES.INVALID_TOKEN]: {
    status: 401,
    message: "Invalid or expired token",
  },
  [CODES.ACCESS_DENIED]: {
    status: 403,
    message: "Access denied",
  },

  [CODES.ASSET_LIBRARY_NOT_FOUND]: {
    status: 404,
    message: "AssetLibrary not found",
  },
  [CODES.ASSET_LIBRARY_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid asset-library status transition",
  },

  [CODES.BRAND_PARTNERSHIPS_NOT_FOUND]: {
    status: 404,
    message: "BrandPartnerships not found",
  },
  [CODES.BRAND_PARTNERSHIPS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid brand-partnerships status transition",
  },

  [CODES.BRAND_PROFILES_NOT_FOUND]: {
    status: 404,
    message: "BrandProfiles not found",
  },
  [CODES.BRAND_PROFILES_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid brand-profiles status transition",
  },

  [CODES.BRIEFINGS_NOT_FOUND]: {
    status: 404,
    message: "Briefings not found",
  },

  [CODES.CONTENT_CALENDAR_NOT_FOUND]: {
    status: 404,
    message: "ContentCalendar not found",
  },
  [CODES.CONTENT_CALENDAR_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid content-calendar status transition",
  },

  [CODES.IMAGE_RIGHTS_CONSENTS_NOT_FOUND]: {
    status: 404,
    message: "ImageRightsConsents not found",
  },
  [CODES.IMAGE_RIGHTS_CONSENTS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid image-rights-consents status transition",
  },

  [CODES.MEDIA_APPEARANCES_NOT_FOUND]: {
    status: 404,
    message: "MediaAppearances not found",
  },
  [CODES.MEDIA_APPEARANCES_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid media-appearances status transition",
  },

  [CODES.MEDIA_REQUESTS_NOT_FOUND]: {
    status: 404,
    message: "MediaRequests not found",
  },
  [CODES.MEDIA_REQUESTS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid media-requests status transition",
  },

  [CODES.MEDIA_TRAINING_NOT_FOUND]: {
    status: 404,
    message: "MediaTraining not found",
  },

  [CODES.REPUTATION_INCIDENTS_NOT_FOUND]: {
    status: 404,
    message: "ReputationIncidents not found",
  },
  [CODES.REPUTATION_INCIDENTS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid reputation-incidents status transition",
  },

  [CODES.SPONSOR_OBLIGATIONS_NOT_FOUND]: {
    status: 404,
    message: "SponsorObligations not found",
  },
  [CODES.SPONSOR_OBLIGATIONS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid sponsor-obligations status transition",
  },

  [CODES.STATEMENTS_NOT_FOUND]: {
    status: 404,
    message: "Statements not found",
  },
  [CODES.STATEMENTS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid statements status transition",
  },

  [CODES.DATABASE_ERROR]: {
    status: 500,
    message: "Database operation failed",
  },
  [CODES.DATABASE_CONSTRAINT_VIOLATION]: {
    status: 409,
    message: "Database constraint violation",
  },
  [CODES.TRANSACTION_FAILED]: {
    status: 500,
    message: "Transaction failed",
  },

  [CODES.JOB_NOT_REGISTERED]: {
    status: 500,
    message: "Job is not registered",
  },
  [CODES.JOB_INVALID_PAYLOAD]: {
    status: 400,
    message: "Invalid job payload",
  },
  [CODES.JOB_EXECUTION_FAILED]: {
    status: 500,
    message: "Job execution failed",
  },
  [CODES.JOB_RETRY_LIMIT_EXCEEDED]: {
    status: 500,
    message: "Job retry limit exceeded",
  },

  [CODES.INTERNAL_SERVER_ERROR]: {
    status: 500,
    message: "Internal server error",
  },
};

export function catalogueEntry(
  code: PprErrorCode,
): ErrorCatalogueEntry {
  return ERROR_CATALOGUE[code];
}
