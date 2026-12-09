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

export { errorHandler } from "./error-handler.ts";
export { notFound } from "./not-found.ts";
