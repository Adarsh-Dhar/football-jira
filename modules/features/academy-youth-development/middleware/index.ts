export {
  authenticate,
  configureAuthentication,
} from "./authenticate.ts";
export type {
  AuthPrincipal,
  TokenVerifier,
} from "./authenticate.ts";

export {
  requirePermission,
  requireAnyPermission,
  configureAuthorization,
} from "./authorize.ts";
export type { PermissionChecker } from "./authorize.ts";

export {
  requireClubContext,
  configureClubAccess,
} from "./require-club-context.ts";
export type { ClubAccessChecker } from "./require-club-context.ts";

export {
  requirePlayerAccess,
  configurePlayerAccess,
} from "./check-player-access.ts";
export type { PlayerAccessChecker } from "./check-player-access.ts";

export {
  requireGuardianAccess,
  configureGuardianAccess,
} from "./check-guardian-access.ts";
export type {
  GuardianAccessChecker,
  GuardianRelationshipContext,
} from "./check-guardian-access.ts";

export {
  requireGuardianConsent,
  configureConsentService,
} from "./verify-guardian-consent.ts";
export type { ConsentChecker } from "./verify-guardian-consent.ts";

export { validateBody } from "./validate-request.ts";
export { validateQuery } from "./validate-query.ts";
export { validateParams } from "./validate-params.ts";

export {
  auditAccess,
  configureAuditWriter,
  buildAuditRecord,
  persistAuditRecord,
  resourceIdFromParam,
} from "./audit-access.ts";
export type {
  AuditRecord,
  AuditWriter,
} from "./audit-access.ts";

export { auditMutation } from "./audit-mutation.ts";

export {
  rateLimit,
  strictRateLimit,
  uploadRateLimit,
  publicApplicationRateLimit,
} from "./rate-limit.ts";

export {
  idempotency,
  configureIdempotencyStore,
} from "./idempotency.ts";
export type {
  IdempotencyStore,
  StoredResponse,
} from "./idempotency.ts";

export {
  validateUpload,
  academyDocumentUpload,
} from "./validate-upload.ts";
export type {
  UploadValidationOptions,
  UploadedFileLike,
} from "./validate-upload.ts";

export { errorHandler } from "./error-handler.ts";
export { notFound } from "./not-found.ts";
