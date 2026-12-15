// Canonical permission vocabulary for MATCHDAY OS.
//
// Every module permission string follows:
//
//   <domain>.<resource>.<action>
//
// e.g. "squad.players.read", "finance.budgets.approve".
//
// ACTIONS is the closed set of verbs the platform understands.
// Modules may keep legacy verbs (manage, all) but new permissions
// should use these so role bundles and field policies stay
// consistent.
export const PERMISSION_ACTIONS = [
  "read",
  "view",
  "create",
  "update",
  "submit",
  "approve",
  "reject",
  "publish",
  "export",
  "delete",
  "archive",
  "manage",
] as const;

export type PermissionAction = (typeof PERMISSION_ACTIONS)[number];

/**
 * Field-level confidentiality classes. A record field tagged with a
 * class requires the matching "<domain>.restricted.<class>.read"
 * permission (in addition to the resource read permission) before it
 * may leave the backend.
 */
export const CONFIDENTIAL_CLASSES = [
  "clinical",
  "safeguarding",
  "welfare",
  "financial",
  "employment",
  "personal",
] as const;

export type ConfidentialClass = (typeof CONFIDENTIAL_CLASSES)[number];

/**
 * Permission that unlocks a confidential field class inside a
 * domain for READS, e.g. restrictedFieldPermission("medical",
 * "clinical") => "medical.restricted.clinical.read".
 */
export function restrictedFieldPermission(
  domain: string,
  cls: ConfidentialClass,
): string {
  return `${domain}.restricted.${cls}.read`;
}

/**
 * Permission that unlocks WRITES to a confidential field class.
 * Viewing sensitive data and changing it are separate grants:
 * "<domain>.restricted.<class>.read" never implies
 * "<domain>.restricted.<class>.update".
 */
export function restrictedFieldWritePermission(
  domain: string,
  cls: ConfidentialClass,
): string {
  return `${domain}.restricted.${cls}.update`;
}
