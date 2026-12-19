// Resolves a verified Forge Invocation Token into the internal
// MATCHDAY OS principal used by every module's auth middleware.
//
// A FIT proves WHICH Atlassian account called the app; it does not
// know about MATCHDAY OS users, clubs, roles or permissions. The
// platform_forge_user_access table bridges that gap: it maps
// (installation, cloud, Atlassian accountId) to an internal user
// and ANY number of club memberships, exactly one of which is the
// persisted active selection (is_active).
import { createHash } from "node:crypto";

import {
  getDatabaseClient,
} from "../features/academy-youth-development/database/index.ts";

import type {
  AuthPrincipal,
} from "../features/club-command-centre/middleware/authenticate.ts";

import {
  InvalidForgeInvocationTokenError,
  verifyForgeInvocationToken,
} from "./forge-invocation-token.ts";

import {
  permissionsForRoles,
} from "../shared/permissions/index.ts";

/**
 * A membership's effective permissions are the union of the
 * default bundles implied by its roles and any explicitly stored
 * grants. Roles alone must never resolve to zero permissions.
 */
function resolveMembershipPermissions(
  roles: readonly string[],
  explicitPermissions: readonly string[],
): string[] {
  return [
    ...new Set([
      ...permissionsForRoles(roles),
      ...explicitPermissions,
    ]),
  ];
}

interface ForgeAccessRow {
  internal_user_id: string;
  club_ref: string;
  roles: string[] | null;
  permissions: string[] | null;
  is_active: boolean;
  updated_at: string | Date;
}

/**
 * An Atlassian user who has a valid Forge token but has not
 * been provisioned in MATCHDAY OS receives an identity with
 * no club membership and no permissions.
 *
 * This allows the module's club-access middleware to return
 * 403 rather than treating a valid Forge token as invalid.
 */
export function unprovisionedUserId(
  installationId: string,
  cloudId: string,
  accountId: string,
): string {
  const bytes = createHash("sha256")
    .update(
      `${installationId}:${cloudId}:${accountId}`,
    )
    .digest()
    .subarray(0, 16);

  // Set UUID version 5 and RFC 4122 variant bits.
  bytes[6] = (bytes[6]! & 0x0f) | 0x50;
  bytes[8] = (bytes[8]! & 0x3f) | 0x80;

  const hex = bytes.toString("hex");

  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    hex.slice(12, 16),
    hex.slice(16, 20),
    hex.slice(20, 32),
  ].join("-");
}

export async function verifyForgePrincipal(
  token: string,
): Promise<AuthPrincipal | null> {
  let identity;

  // Invalid FIT => null => authentication middleware returns 401.
  // Database or configuration problems must not be disguised
  // as invalid credentials.
  try {
    identity = await verifyForgeInvocationToken(token);
  } catch (error) {
    if (
      error instanceof InvalidForgeInvocationTokenError
    ) {
      return null;
    }

    throw error;
  }

  const db = await getDatabaseClient();

  // Every live membership for this account. Revoked rows are
  // excluded; the partial unique index guarantees at most one
  // is_active row, but the ordering below still defends against
  // legacy data by preferring the active row, then the most
  // recently touched one.
  const result =
    await db.query<ForgeAccessRow>(
      `
      SELECT
        internal_user_id,
        club_ref,
        roles,
        permissions,
        is_active,
        updated_at

      FROM platform_forge_user_access

      WHERE installation_id = $1
        AND cloud_id = $2
        AND atlassian_account_id = $3
        AND revoked_at IS NULL

      ORDER BY is_active DESC, updated_at DESC
      `,
      [
        identity.installationId,
        identity.cloudId,
        identity.accountId,
      ],
    );

  const rows = result.rows;

  // Valid Forge identity, but not yet provisioned in MATCHDAY OS.
  if (rows.length === 0) {
    return {
      userId: unprovisionedUserId(
        identity.installationId,
        identity.cloudId,
        identity.accountId,
      ),

      roles: [],
      permissions: [],
      clubIds: [],
      atlassianAccountId: identity.accountId,
    };
  }

  // clubIds carries EVERY live membership so requireClubContext can
  // authorise requests against any of the user's clubs. clubId,
  // roles and permissions come from the single active selection
  // only - permissions are never merged across clubs.
  const active = rows.find((row) => row.is_active) ?? rows[0]!;

  const clubIds = [
    ...new Set(rows.map((row) => row.club_ref)),
  ];

  return {
    userId: active.internal_user_id,

    clubId: active.club_ref,

    clubIds,

    roles: active.roles ?? [],

    permissions: resolveMembershipPermissions(
      active.roles ?? [],
      active.permissions ?? [],
    ),

    atlassianAccountId: identity.accountId,
  };
}
