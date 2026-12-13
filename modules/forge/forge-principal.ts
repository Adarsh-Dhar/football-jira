// Resolves a verified Forge Invocation Token into the internal
// MATCHDAY OS principal used by every module's auth middleware.
//
// A FIT proves WHICH Atlassian account called the app; it does not
// know about MATCHDAY OS users, clubs, roles or permissions. The
// platform_forge_user_access table bridges that gap: it maps
// (installation, cloud, Atlassian accountId) to an internal user
// and club membership.
import {
  getDatabaseClient,
} from "../features/academy-youth-development/database/index.ts";

import type {
  AuthPrincipal,
} from "../features/club-command-centre/middleware/authenticate.ts";

import {
  verifyForgeInvocationToken,
} from "./forge-invocation-token.ts";

interface ForgeAccessRow {
  internal_user_id: string;
  club_ref: string;
  roles: string[] | null;
  permissions: string[] | null;
}

export async function verifyForgePrincipal(
  token: string,
): Promise<AuthPrincipal | null> {
  const identity =
    await verifyForgeInvocationToken(token);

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
      `,
      [
        identity.installationId,
        identity.cloudId,
        identity.accountId,
      ],
    );

  const rows = result.rows;

  if (rows.length === 0) {
    return null;
  }

  const userIds = [
    ...new Set(
      rows.map((row) => row.internal_user_id),
    ),
  ];

  if (userIds.length !== 1) {
    throw new Error(
      "Conflicting internal user mappings for Forge identity",
    );
  }

  const clubIds = [
    ...new Set(
      rows.map((row) => row.club_ref),
    ),
  ];

  const roles = [
    ...new Set(
      rows.flatMap(
        (row) => row.roles ?? [],
      ),
    ),
  ];

  const permissions = [
    ...new Set(
      rows.flatMap(
        (row) => row.permissions ?? [],
      ),
    ),
  ];

  return {
    userId: userIds[0]!,

    clubId: clubIds[0],

    clubIds,

    roles,

    permissions,
  };
}
