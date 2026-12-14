// Resolves a verified Forge Invocation Token into the internal
// MATCHDAY OS principal used by every module's auth middleware.
//
// A FIT proves WHICH Atlassian account called the app; it does not
// know about MATCHDAY OS users, clubs, roles or permissions. The
// platform_forge_user_access table bridges that gap: it maps
// (installation, cloud, Atlassian accountId) to an internal user
// and a single active club membership.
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

interface ForgeAccessRow {
  internal_user_id: string;
  club_ref: string;
  roles: string[] | null;
  permissions: string[] | null;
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

  const result =
    await db.query<ForgeAccessRow>(
      `
      SELECT
        internal_user_id,
        club_ref,
        roles,
        permissions

      FROM platform_forge_user_access

      WHERE installation_id = $1
        AND cloud_id = $2
        AND atlassian_account_id = $3
        AND is_active = true

      LIMIT 2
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
    };
  }

  // Never merge permissions from multiple club memberships.
  if (rows.length !== 1) {
    throw new Error(
      "Multiple active club mappings exist for this Forge identity",
    );
  }

  const row = rows[0]!;

  return {
    userId: row.internal_user_id,

    clubId: row.club_ref,

    clubIds: [
      row.club_ref,
    ],

    roles: row.roles ?? [],

    permissions: row.permissions ?? [],
  };
}
