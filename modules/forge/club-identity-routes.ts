// Forge identity and club-linking routes, mounted at /forge.
//
// These endpoints are the only way an Atlassian account becomes a
// MATCHDAY OS user. Every request must carry a valid Forge
// Invocation Token; the (installation, cloud, account) triple used
// for provisioning always comes from the verified token claims,
// never from request input.
//
// Joining an EXISTING club is invitation-only: a club administrator
// creates an invitation bound to the invitee's Atlassian account id,
// and /forge/claim-club redeems it atomically. Creating a NEW club
// stays self-service, and its creator becomes that club's admin.
// One Atlassian account may hold memberships in MANY clubs; exactly
// one is the persisted active selection, switched via
// POST /forge/club/active.
import { randomUUID } from "node:crypto";

import { Router } from "express";
import type { Request, Response } from "express";

import {
  getDatabaseClient,
} from "../features/academy-youth-development/database/index.ts";

import { runWithClubContext } from "../shared/database/context.ts";

import {
  InvalidForgeInvocationTokenError,
  verifyForgeInvocationToken,
} from "./forge-invocation-token.ts";
import type { ForgeInvocationContext } from "./forge-invocation-token.ts";

import { unprovisionedUserId } from "./forge-principal.ts";

const router = Router();

interface AccessRow {
  internal_user_id: string;
  club_ref: string;
  roles: string[] | null;
  permissions: string[] | null;
  is_active: boolean;
}

interface ClubRow {
  id: string;
  name: string;
  slug: string;
}

interface InvitationRow {
  id: string;
  club_ref: string;
  roles: string[];
  permissions: string[];
  expires_at: string | Date;
}

const ADMIN_ROLE = "admin";
const ADMIN_PERMISSIONS = ["*"];

const ROLE_RE = /^[a-z][a-z0-9._-]{0,63}$/;
const PERMISSION_RE = /^[a-z*][a-z0-9._*-]{0,99}$/;
const ACCOUNT_ID_RE = /^[A-Za-z0-9:_.-]{1,128}$/;
const DEFAULT_INVITATION_DAYS = 7;
const MAX_INVITATION_DAYS = 30;

function bearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header) return null;
  const match = header.match(/^Bearer\s+(.+)$/i);
  return match?.[1]?.trim() ?? null;
}

/**
 * Verifies the Forge Invocation Token and returns the identity.
 * Sends the error response itself and returns null on failure.
 */
async function requireIdentity(
  req: Request,
  res: Response,
): Promise<ForgeInvocationContext | null> {
  const token = bearerToken(req);

  if (!token) {
    res.status(401).json({ error: "Missing Forge invocation token" });
    return null;
  }

  try {
    return await verifyForgeInvocationToken(token);
  } catch (error) {
    if (error instanceof InvalidForgeInvocationTokenError) {
      res.status(401).json({
        error: "Forge invocation verification failed",
      });
      return null;
    }
    throw error;
  }
}

async function listAccessRows(
  identity: ForgeInvocationContext,
): Promise<AccessRow[]> {
  const db = await getDatabaseClient();
  const result = await db.query<AccessRow>(
    `
    SELECT
      internal_user_id,
      club_ref,
      roles,
      permissions,
      is_active
    FROM platform_forge_user_access
    WHERE installation_id = $1
      AND cloud_id = $2
      AND atlassian_account_id = $3
      AND revoked_at IS NULL
    ORDER BY is_active DESC, created_at
    `,
    [
      identity.installationId,
      identity.cloudId,
      identity.accountId,
    ],
  );
  return result.rows;
}

/** Club display names live behind clubs RLS, so each row is read
 * inside its own tenant context. */
async function clubName(clubId: string): Promise<string> {
  const db = await getDatabaseClient();
  const rows = await runWithClubContext(clubId, async () => {
    const result = await db.query<{ name: string }>(
      `SELECT name FROM clubs WHERE id = $1`,
      [clubId],
    );
    return result.rows;
  });
  return rows[0]?.name ?? "Unknown club";
}

/** Pending, unexpired invitations addressed to this exact account.
 * This replaces the former open club directory: an account can only
 * ever see clubs that invited it. */
async function listPendingInvitations(
  identity: ForgeInvocationContext,
): Promise<InvitationRow[]> {
  const db = await getDatabaseClient();
  const result = await db.query<InvitationRow>(
    `
    SELECT id, club_ref, roles, permissions, expires_at
    FROM platform_forge_club_invitations
    WHERE installation_id = $1
      AND cloud_id = $2
      AND invitee_account_id = $3
      AND accepted_at IS NULL
      AND revoked_at IS NULL
      AND expires_at > now()
    ORDER BY created_at
    `,
    [identity.installationId, identity.cloudId, identity.accountId],
  );
  return result.rows;
}

async function bootstrapPayload(
  identity: ForgeInvocationContext,
) {
  const rows = await listAccessRows(identity);

  const clubs = await Promise.all(
    rows.map(async (row) => ({
      clubId: row.club_ref,
      clubName: await clubName(row.club_ref),
      roles: row.roles ?? [],
      isActive: row.is_active,
    })),
  );

  const active = rows.find((row) => row.is_active);

  return {
    accountId: identity.accountId,
    cloudId: identity.cloudId,
    installationId: identity.installationId,
    needsProvisioning: clubs.length === 0,
    activeClubId: active?.club_ref ?? null,
    roles: active?.roles ?? [],
    clubs,
    // Clubs that have invited this account and not yet been
    // redeemed. Kept under the `directory` key (same
    // { clubId, clubName } shape) so existing clients keep working;
    // it is populated for provisioned users too so they can accept
    // invitations to additional clubs.
    directory:
      await Promise.all(
        (await listPendingInvitations(identity)).map(
          async (invitation) => ({
            invitationId: invitation.id,
            clubId: invitation.club_ref,
            clubName: await clubName(invitation.club_ref),
            roles: invitation.roles,
            expiresAt: invitation.expires_at,
          }),
        ),
      ),
  };
}

// GET /forge/bootstrap - verified identity plus every club the
// account is linked to. Drives the app's onboarding and club
// switcher.
router.get("/bootstrap", async (req, res) => {
  try {
    const identity = await requireIdentity(req, res);
    if (!identity) return;

    res.status(200).json(await bootstrapPayload(identity));
  } catch (error) {
    console.error("[forge] bootstrap failed", error);
    res.status(500).json({ error: "Bootstrap failed" });
  }
});

function slugify(name: string): string {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return slug || "club";
}

async function insertAccessRow(
  identity: ForgeInvocationContext,
  clubId: string,
  roles: string[],
  permissions: string[],
): Promise<void> {
  const db = await getDatabaseClient();
  // is_active is computed, not assumed: the FIRST live membership
  // becomes the active selection; later ones stay inactive until the
  // user switches. ON CONFLICT revives a previously revoked row
  // (re-invitation after revocation) without duplicating it.
  await db.query(
    `
    INSERT INTO platform_forge_user_access (
      installation_id,
      cloud_id,
      atlassian_account_id,
      internal_user_id,
      club_ref,
      roles,
      permissions,
      is_active
    )
    SELECT $1, $2, $3, $4, $5, $6, $7,
      NOT EXISTS (
        SELECT 1
        FROM platform_forge_user_access a
        WHERE a.installation_id = $1
          AND a.cloud_id = $2
          AND a.atlassian_account_id = $3
          AND a.is_active
          AND a.revoked_at IS NULL
      )
    ON CONFLICT (installation_id, atlassian_account_id, club_ref)
    DO UPDATE SET
      roles = EXCLUDED.roles,
      permissions = EXCLUDED.permissions,
      revoked_at = NULL,
      updated_at = now()
    `,
    [
      identity.installationId,
      identity.cloudId,
      identity.accountId,
      unprovisionedUserId(
        identity.installationId,
        identity.cloudId,
        identity.accountId,
      ),
      clubId,
      roles,
      permissions,
    ],
  );
}

/**
 * Redeems a pending invitation and creates the membership in ONE
 * statement, so an invitation can never be consumed without a
 * membership (or the reverse) and can never be redeemed twice. The
 * invitation must belong to the verified token triple.
 */
async function redeemInvitation(
  identity: ForgeInvocationContext,
  match: { invitationId?: string; clubId?: string },
): Promise<string | null> {
  const db = await getDatabaseClient();
  const result = await db.query<{ club_ref: string }>(
    `
    WITH invitation AS (
      UPDATE platform_forge_club_invitations
      SET accepted_at = now()
      WHERE id = (
        SELECT id
        FROM platform_forge_club_invitations
        WHERE installation_id = $1
          AND cloud_id = $2
          AND invitee_account_id = $3
          AND accepted_at IS NULL
          AND revoked_at IS NULL
          AND expires_at > now()
          AND ($4::uuid IS NULL OR id = $4::uuid)
          AND ($5::uuid IS NULL OR club_ref = $5::uuid)
        ORDER BY created_at
        LIMIT 1
        FOR UPDATE
      )
      RETURNING club_ref, roles, permissions
    )
    INSERT INTO platform_forge_user_access (
      installation_id,
      cloud_id,
      atlassian_account_id,
      internal_user_id,
      club_ref,
      roles,
      permissions,
      is_active
    )
    SELECT $1, $2, $3, $6::uuid, club_ref, roles, permissions,
      NOT EXISTS (
        SELECT 1
        FROM platform_forge_user_access a
        WHERE a.installation_id = $1
          AND a.cloud_id = $2
          AND a.atlassian_account_id = $3
          AND a.is_active
          AND a.revoked_at IS NULL
      )
    FROM invitation
    ON CONFLICT (installation_id, atlassian_account_id, club_ref)
    DO UPDATE SET
      roles = EXCLUDED.roles,
      permissions = EXCLUDED.permissions,
      revoked_at = NULL,
      updated_at = now()
    RETURNING club_ref
    `,
    [
      identity.installationId,
      identity.cloudId,
      identity.accountId,
      match.invitationId ?? null,
      match.clubId ?? null,
      unprovisionedUserId(
        identity.installationId,
        identity.cloudId,
        identity.accountId,
      ),
    ],
  );
  return result.rows[0]?.club_ref ?? null;
}

function isUuidString(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    value,
  );
}

// POST /forge/claim-club - provisions the verified Atlassian account.
//   - { name }: creates a NEW club; the caller becomes its admin.
//   - { invitationId } or { clubId }: joins an EXISTING club, but only
//     by redeeming a pending invitation addressed to this account.
//     The roles/permissions come from the invitation, never from the
//     request. Without an invitation the answer is 403 and nothing is
//     revealed about whether the club exists.
router.post("/claim-club", async (req, res) => {
  try {
    const identity = await requireIdentity(req, res);
    if (!identity) return;

    // Accounts may belong to MANY clubs. Joining an existing club
    // still requires a pending invitation; creating a new club is
    // always self-service. Duplicate membership for the same
    // account+club is impossible (primary key + upsert).
    const db = await getDatabaseClient();
    const body = (req.body ?? {}) as {
      clubId?: unknown;
      invitationId?: unknown;
      name?: unknown;
    };

    let clubId: string;

    const wantsExisting =
      (typeof body.clubId === "string" && body.clubId.trim() !== "") ||
      (typeof body.invitationId === "string" &&
        body.invitationId.trim() !== "");

    if (wantsExisting) {
      const invitationId =
        typeof body.invitationId === "string"
          ? body.invitationId.trim()
          : undefined;
      const requestedClubId =
        typeof body.clubId === "string" ? body.clubId.trim() : undefined;

      if (
        (invitationId && !isUuidString(invitationId)) ||
        (requestedClubId && !isUuidString(requestedClubId))
      ) {
        res.status(400).json({ error: "Invalid invitation or club id" });
        return;
      }
      const joined = await redeemInvitation(identity, {
        invitationId,
        clubId: requestedClubId,
      });
      if (!joined) {
        res.status(403).json({
          error:
            "Joining an existing club requires a valid invitation from a club administrator",
        });
        return;
      }
      clubId = joined;
    } else {
      const name =
        typeof body.name === "string" ? body.name.trim() : "";
      if (!name || name.length > 120) {
        res.status(400).json({
          error: "A club name between 1 and 120 characters is required",
        });
        return;
      }

      // Slugs are unique; retry with a numeric suffix on collision.
      // The id is generated here and the INSERT runs inside that new
      // club's tenant context, so RETURNING satisfies the tenant-only
      // SELECT policy now that the open club directory is gone.
      const base = slugify(name);
      let created: ClubRow | null = null;
      for (let attempt = 0; attempt < 5 && !created; attempt += 1) {
        const slug =
          attempt === 0 ? base : `${base}-${attempt + 1}`;
        const newId = randomUUID();
        try {
          created = await runWithClubContext(newId, async () => {
            const result = await db.query<ClubRow>(
              `INSERT INTO clubs (id, name, slug)
               VALUES ($1, $2, $3)
               RETURNING id, name, slug`,
              [newId, name, slug],
            );
            return result.rows[0] ?? null;
          });
        } catch (error) {
          const code = (error as { code?: string }).code;
          if (code !== "23505") throw error;
        }
      }
      if (!created) {
        res.status(409).json({
          error: "Could not allocate a unique club slug",
        });
        return;
      }
      clubId = created.id;
    }

    // Only reached for brand-new clubs: the creator administers them.
    // Invitation redemption already created its membership above.
    if (!wantsExisting) {
      await insertAccessRow(identity, clubId, [ADMIN_ROLE], ADMIN_PERMISSIONS);
    }

    res.status(201).json(await bootstrapPayload(identity));
  } catch (error) {
    console.error("[forge] claim-club failed", error);
    res.status(500).json({ error: "Club linking failed" });
  }
});

interface ActiveMembership {
  row: AccessRow;
  clubId: string;
}

async function activeMembership(
  identity: ForgeInvocationContext,
): Promise<ActiveMembership | null> {
  const row = (await listAccessRows(identity)).find(
    (item) => item.is_active,
  );
  if (!row) return null;
  return { row, clubId: row.club_ref };
}

function isClubAdmin(membership: ActiveMembership): boolean {
  const roles = membership.row.roles ?? [];
  const permissions = membership.row.permissions ?? [];
  return (
    roles.includes(ADMIN_ROLE) ||
    permissions.includes("*") ||
    permissions.includes("forge.club.manage")
  );
}

// GET /forge/club - the caller's active club profile.
router.get("/club", async (req, res) => {
  try {
    const identity = await requireIdentity(req, res);
    if (!identity) return;

    const membership = await activeMembership(identity);
    if (!membership) {
      res.status(403).json({
        error: "No active club membership for this account",
      });
      return;
    }

    const db = await getDatabaseClient();
    const club = await runWithClubContext(
      membership.clubId,
      async () => {
        const result = await db.query<ClubRow>(
          `SELECT id, name, slug FROM clubs WHERE id = $1`,
          [membership.clubId],
        );
        return result.rows[0] ?? null;
      },
    );

    if (!club) {
      res.status(404).json({ error: "Club not found" });
      return;
    }

    res.status(200).json({
      club: {
        clubId: club.id,
        name: club.name,
        slug: club.slug,
      },
      roles: membership.row.roles ?? [],
    });
  } catch (error) {
    console.error("[forge] club profile failed", error);
    res.status(500).json({ error: "Club profile request failed" });
  }
});

// PATCH /forge/club - rename the caller's active club. Requires the
// admin role; RLS additionally confines the UPDATE to the caller's
// own club row.
router.patch("/club", async (req, res) => {
  try {
    const identity = await requireIdentity(req, res);
    if (!identity) return;

    const membership = await activeMembership(identity);
    if (!membership) {
      res.status(403).json({
        error: "No active club membership for this account",
      });
      return;
    }

    if (!isClubAdmin(membership)) {
      res.status(403).json({
        error: "Only a club administrator can rename the club",
      });
      return;
    }

    const body = (req.body ?? {}) as { name?: unknown };
    const name =
      typeof body.name === "string" ? body.name.trim() : "";
    if (!name || name.length > 120) {
      res.status(400).json({
        error: "A club name between 1 and 120 characters is required",
      });
      return;
    }

    const db = await getDatabaseClient();
    const club = await runWithClubContext(
      membership.clubId,
      async () => {
        const result = await db.query<ClubRow>(
          `UPDATE clubs
           SET name = $1, updated_at = now()
           WHERE id = $2
           RETURNING id, name, slug`,
          [name, membership.clubId],
        );
        return result.rows[0] ?? null;
      },
    );

    if (!club) {
      res.status(404).json({ error: "Club not found" });
      return;
    }

    res.status(200).json({
      club: {
        clubId: club.id,
        name: club.name,
        slug: club.slug,
      },
    });
  } catch (error) {
    console.error("[forge] club rename failed", error);
    res.status(500).json({ error: "Club rename failed" });
  }
});

function holdsFullAdmin(membership: ActiveMembership): boolean {
  return (
    (membership.row.roles ?? []).includes(ADMIN_ROLE) ||
    (membership.row.permissions ?? []).includes("*")
  );
}

async function requireClubAdmin(
  req: Request,
  res: Response,
): Promise<{
  identity: ForgeInvocationContext;
  membership: ActiveMembership;
} | null> {
  const identity = await requireIdentity(req, res);
  if (!identity) return null;

  const membership = await activeMembership(identity);
  if (!membership) {
    res.status(403).json({
      error: "No active club membership for this account",
    });
    return null;
  }
  if (!isClubAdmin(membership)) {
    res.status(403).json({
      error: "Only a club administrator can manage invitations",
    });
    return null;
  }
  return { identity, membership };
}

// POST /forge/club/invitations - invite an Atlassian account (on the
// caller's own site) to the caller's active club.
router.post("/club/invitations", async (req, res) => {
  try {
    const ctx = await requireClubAdmin(req, res);
    if (!ctx) return;
    const { identity, membership } = ctx;

    const body = (req.body ?? {}) as {
      accountId?: unknown;
      roles?: unknown;
      permissions?: unknown;
      expiresInDays?: unknown;
    };

    const accountId =
      typeof body.accountId === "string" ? body.accountId.trim() : "";
    if (!ACCOUNT_ID_RE.test(accountId)) {
      res.status(400).json({ error: "A valid Atlassian accountId is required" });
      return;
    }

    const roles = Array.isArray(body.roles) ? body.roles : [];
    const permissions = Array.isArray(body.permissions)
      ? body.permissions
      : [];
    if (
      roles.length === 0 ||
      roles.length > 10 ||
      permissions.length > 100 ||
      !roles.every((r) => typeof r === "string" && ROLE_RE.test(r)) ||
      !permissions.every(
        (p) => typeof p === "string" && PERMISSION_RE.test(p),
      )
    ) {
      res.status(400).json({
        error: "At least one valid role is required; roles/permissions are malformed",
      });
      return;
    }

    // Nobody can hand out more than they hold.
    const grantsAdmin =
      (roles as string[]).includes(ADMIN_ROLE) ||
      (permissions as string[]).includes("*");
    if (grantsAdmin && !holdsFullAdmin(membership)) {
      res.status(403).json({
        error: "Only a full administrator can grant administrator access",
      });
      return;
    }

    const days =
      typeof body.expiresInDays === "number" &&
      Number.isInteger(body.expiresInDays) &&
      body.expiresInDays >= 1 &&
      body.expiresInDays <= MAX_INVITATION_DAYS
        ? body.expiresInDays
        : DEFAULT_INVITATION_DAYS;

    const db = await getDatabaseClient();
    try {
      const result = await db.query<{ id: string; expires_at: string }>(
        `
        INSERT INTO platform_forge_club_invitations (
          installation_id, cloud_id, invitee_account_id, club_ref,
          roles, permissions, invited_by_user_id, expires_at
        ) VALUES (
          $1, $2, $3, $4, $5, $6, $7,
          now() + ($8::int * interval '1 day')
        )
        RETURNING id, expires_at
        `,
        [
          identity.installationId,
          identity.cloudId,
          accountId,
          membership.clubId,
          roles,
          permissions,
          membership.row.internal_user_id,
          days,
        ],
      );
      res.status(201).json({
        invitation: {
          invitationId: result.rows[0]!.id,
          accountId,
          clubId: membership.clubId,
          roles,
          permissions,
          expiresAt: result.rows[0]!.expires_at,
        },
      });
    } catch (error) {
      if ((error as { code?: string }).code === "23505") {
        res.status(409).json({
          error: "A pending invitation already exists for this account",
        });
        return;
      }
      throw error;
    }
  } catch (error) {
    console.error("[forge] create invitation failed", error);
    res.status(500).json({ error: "Invitation request failed" });
  }
});

// GET /forge/club/invitations - pending invitations of the caller's club.
router.get("/club/invitations", async (req, res) => {
  try {
    const ctx = await requireClubAdmin(req, res);
    if (!ctx) return;

    const db = await getDatabaseClient();
    const result = await db.query<{
      id: string;
      invitee_account_id: string;
      roles: string[];
      expires_at: string;
    }>(
      `
      SELECT id, invitee_account_id, roles, expires_at
      FROM platform_forge_club_invitations
      WHERE club_ref = $1
        AND installation_id = $2
        AND cloud_id = $3
        AND accepted_at IS NULL
        AND revoked_at IS NULL
        AND expires_at > now()
      ORDER BY created_at DESC
      `,
      [
        ctx.membership.clubId,
        ctx.identity.installationId,
        ctx.identity.cloudId,
      ],
    );
    res.status(200).json({
      invitations: result.rows.map((row) => ({
        invitationId: row.id,
        accountId: row.invitee_account_id,
        roles: row.roles,
        expiresAt: row.expires_at,
      })),
    });
  } catch (error) {
    console.error("[forge] list invitations failed", error);
    res.status(500).json({ error: "Invitation request failed" });
  }
});

// DELETE /forge/club/invitations/:id - revoke a pending invitation.
router.delete("/club/invitations/:id", async (req, res) => {
  try {
    const ctx = await requireClubAdmin(req, res);
    if (!ctx) return;

    const id = String(req.params.id ?? "");
    if (!isUuidString(id)) {
      res.status(400).json({ error: "Invalid invitation id" });
      return;
    }

    const db = await getDatabaseClient();
    const result = await db.query<{ id: string }>(
      `
      UPDATE platform_forge_club_invitations
      SET revoked_at = now()
      WHERE id = $1
        AND club_ref = $2
        AND accepted_at IS NULL
        AND revoked_at IS NULL
      RETURNING id
      `,
      [id, ctx.membership.clubId],
    );
    if (result.rows.length === 0) {
      res.status(404).json({ error: "Pending invitation not found" });
      return;
    }
    res.status(200).json({ revoked: true });
  } catch (error) {
    console.error("[forge] revoke invitation failed", error);
    res.status(500).json({ error: "Invitation request failed" });
  }
});

// POST /forge/club/active - persist the caller's active club
// selection. The target must be a live membership of the verified
// account; the UPDATE is a single statement so the "exactly one
// active club" invariant can never be observed half-applied.
router.post("/club/active", async (req, res) => {
  try {
    const identity = await requireIdentity(req, res);
    if (!identity) return;

    const body = (req.body ?? {}) as { clubId?: unknown };
    const clubId =
      typeof body.clubId === "string" ? body.clubId.trim() : "";
    if (!isUuidString(clubId)) {
      res.status(400).json({ error: "A valid clubId is required" });
      return;
    }

    const db = await getDatabaseClient();
    const result = await db.query<{ club_ref: string }>(
      `
      WITH target AS (
        SELECT 1
        FROM platform_forge_user_access
        WHERE installation_id = $1
          AND cloud_id = $2
          AND atlassian_account_id = $3
          AND club_ref = $4::uuid
          AND revoked_at IS NULL
      )
      UPDATE platform_forge_user_access f
      SET is_active = (f.club_ref = $4::uuid),
          updated_at = now()
      FROM target
      WHERE f.installation_id = $1
        AND f.cloud_id = $2
        AND f.atlassian_account_id = $3
        AND f.revoked_at IS NULL
      RETURNING f.club_ref
      `,
      [
        identity.installationId,
        identity.cloudId,
        identity.accountId,
        clubId,
      ],
    );

    if (result.rows.length === 0) {
      res.status(403).json({
        error: "No membership exists for this club",
      });
      return;
    }

    res.status(200).json(await bootstrapPayload(identity));
  } catch (error) {
    console.error("[forge] switch club failed", error);
    res.status(500).json({ error: "Club switch failed" });
  }
});

interface MemberRow {
  atlassian_account_id: string;
  internal_user_id: string;
  roles: string[] | null;
  permissions: string[] | null;
  is_active: boolean;
  created_at: string | Date;
}

function memberIsFullAdmin(row: MemberRow): boolean {
  const roles = row.roles ?? [];
  const permissions = row.permissions ?? [];
  return (
    roles.includes(ADMIN_ROLE) ||
    permissions.includes("*") ||
    permissions.includes("forge.club.manage")
  );
}

// GET /forge/club/members - every live membership of the caller's
// active club. Club administrators only.
router.get("/club/members", async (req, res) => {
  try {
    const ctx = await requireClubAdmin(req, res);
    if (!ctx) return;

    const db = await getDatabaseClient();
    const result = await db.query<MemberRow>(
      `
      SELECT atlassian_account_id, internal_user_id, roles,
             permissions, is_active, created_at
      FROM platform_forge_user_access
      WHERE club_ref = $1
        AND installation_id = $2
        AND cloud_id = $3
        AND revoked_at IS NULL
      ORDER BY created_at
      `,
      [
        ctx.membership.clubId,
        ctx.identity.installationId,
        ctx.identity.cloudId,
      ],
    );

    res.status(200).json({
      members: result.rows.map((row) => ({
        accountId: row.atlassian_account_id,
        userId: row.internal_user_id,
        roles: row.roles ?? [],
        permissions: row.permissions ?? [],
        isActive: row.is_active,
        joinedAt: row.created_at,
      })),
    });
  } catch (error) {
    console.error("[forge] list members failed", error);
    res.status(500).json({ error: "Member request failed" });
  }
});

function parseRoleGrant(
  body: { roles?: unknown; permissions?: unknown },
): { roles: string[]; permissions: string[] } | null {
  const roles = Array.isArray(body.roles) ? body.roles : null;
  const permissions = Array.isArray(body.permissions)
    ? body.permissions
    : null;
  if (
    !roles ||
    roles.length === 0 ||
    roles.length > 10 ||
    (permissions?.length ?? 0) > 100 ||
    !roles.every((r) => typeof r === "string" && ROLE_RE.test(r)) ||
    !(permissions ?? []).every(
      (p) => typeof p === "string" && PERMISSION_RE.test(p),
    )
  ) {
    return null;
  }
  return { roles: roles as string[], permissions: (permissions ?? []) as string[] };
}

// PATCH /forge/club/members/:accountId - change a member's roles and
// permissions. Administrators cannot escalate beyond their own
// grants, and a club can never be left without a full administrator.
router.patch("/club/members/:accountId", async (req, res) => {
  try {
    const ctx = await requireClubAdmin(req, res);
    if (!ctx) return;
    const { identity, membership } = ctx;

    const accountId = String(req.params.accountId ?? "");
    if (!ACCOUNT_ID_RE.test(accountId)) {
      res.status(400).json({ error: "Invalid Atlassian accountId" });
      return;
    }

    const body = (req.body ?? {}) as {
      roles?: unknown;
      permissions?: unknown;
    };
    const grant = parseRoleGrant(body);
    if (!grant) {
      res.status(400).json({
        error:
          "At least one valid role is required; roles/permissions are malformed",
      });
      return;
    }

    const grantsAdmin =
      grant.roles.includes(ADMIN_ROLE) ||
      grant.permissions.includes("*");
    if (grantsAdmin && !holdsFullAdmin(membership)) {
      res.status(403).json({
        error: "Only a full administrator can grant administrator access",
      });
      return;
    }

    const db = await getDatabaseClient();
    const target = await db.query<MemberRow>(
      `
      SELECT atlassian_account_id, internal_user_id, roles,
             permissions, is_active, created_at
      FROM platform_forge_user_access
      WHERE club_ref = $1
        AND installation_id = $2
        AND cloud_id = $3
        AND atlassian_account_id = $4
        AND revoked_at IS NULL
      `,
      [
        membership.clubId,
        identity.installationId,
        identity.cloudId,
        accountId,
      ],
    );
    const targetRow = target.rows[0];
    if (!targetRow) {
      res.status(404).json({ error: "Member not found" });
      return;
    }

    // Non-full-admins may not modify a full administrator's row.
    if (memberIsFullAdmin(targetRow) && !holdsFullAdmin(membership)) {
      res.status(403).json({
        error: "Only a full administrator can modify an administrator",
      });
      return;
    }

    // Demoting the last full administrator would lock the club out.
    const demotesAdmin =
      memberIsFullAdmin(targetRow) &&
      !grant.roles.includes(ADMIN_ROLE) &&
      !grant.permissions.includes("*");
    if (demotesAdmin) {
      const others = await db.query<{ count: string }>(
        `
        SELECT count(*)::text AS count
        FROM platform_forge_user_access
        WHERE club_ref = $1
          AND installation_id = $2
          AND cloud_id = $3
          AND revoked_at IS NULL
          AND atlassian_account_id <> $4
          AND (
            roles @> ARRAY['admin']::text[]
            OR permissions @> ARRAY['*']::text[]
          )
        `,
        [
          membership.clubId,
          identity.installationId,
          identity.cloudId,
          accountId,
        ],
      );
      if (Number(others.rows[0]?.count ?? "0") === 0) {
        res.status(409).json({
          error: "Cannot remove the club's last full administrator",
        });
        return;
      }
    }

    const updated = await db.query<MemberRow>(
      `
      UPDATE platform_forge_user_access
      SET roles = $5, permissions = $6, updated_at = now()
      WHERE club_ref = $1
        AND installation_id = $2
        AND cloud_id = $3
        AND atlassian_account_id = $4
        AND revoked_at IS NULL
      RETURNING atlassian_account_id, internal_user_id, roles,
                permissions, is_active, created_at
      `,
      [
        membership.clubId,
        identity.installationId,
        identity.cloudId,
        accountId,
        grant.roles,
        grant.permissions,
      ],
    );

    const row = updated.rows[0]!;
    res.status(200).json({
      member: {
        accountId: row.atlassian_account_id,
        userId: row.internal_user_id,
        roles: row.roles ?? [],
        permissions: row.permissions ?? [],
        isActive: row.is_active,
        joinedAt: row.created_at,
      },
    });
  } catch (error) {
    console.error("[forge] update member failed", error);
    res.status(500).json({ error: "Member update failed" });
  }
});

// DELETE /forge/club/members/:accountId - revoke a membership. The
// row is kept (revoked_at) so history survives; the user loses all
// access to this club immediately. A user cannot revoke themselves,
// and the last full administrator cannot be removed.
router.delete("/club/members/:accountId", async (req, res) => {
  try {
    const ctx = await requireClubAdmin(req, res);
    if (!ctx) return;
    const { identity, membership } = ctx;

    const accountId = String(req.params.accountId ?? "");
    if (!ACCOUNT_ID_RE.test(accountId)) {
      res.status(400).json({ error: "Invalid Atlassian accountId" });
      return;
    }
    if (accountId === identity.accountId) {
      res.status(400).json({
        error: "You cannot revoke your own membership",
      });
      return;
    }

    const db = await getDatabaseClient();
    const target = await db.query<MemberRow>(
      `
      SELECT atlassian_account_id, internal_user_id, roles,
             permissions, is_active, created_at
      FROM platform_forge_user_access
      WHERE club_ref = $1
        AND installation_id = $2
        AND cloud_id = $3
        AND atlassian_account_id = $4
        AND revoked_at IS NULL
      `,
      [
        membership.clubId,
        identity.installationId,
        identity.cloudId,
        accountId,
      ],
    );
    const targetRow = target.rows[0];
    if (!targetRow) {
      res.status(404).json({ error: "Member not found" });
      return;
    }
    if (memberIsFullAdmin(targetRow) && !holdsFullAdmin(membership)) {
      res.status(403).json({
        error: "Only a full administrator can revoke an administrator",
      });
      return;
    }
    if (memberIsFullAdmin(targetRow)) {
      const others = await db.query<{ count: string }>(
        `
        SELECT count(*)::text AS count
        FROM platform_forge_user_access
        WHERE club_ref = $1
          AND installation_id = $2
          AND cloud_id = $3
          AND revoked_at IS NULL
          AND atlassian_account_id <> $4
          AND (
            roles @> ARRAY['admin']::text[]
            OR permissions @> ARRAY['*']::text[]
          )
        `,
        [
          membership.clubId,
          identity.installationId,
          identity.cloudId,
          accountId,
        ],
      );
      if (Number(others.rows[0]?.count ?? "0") === 0) {
        res.status(409).json({
          error: "Cannot remove the club's last full administrator",
        });
        return;
      }
    }

    await db.query(
      `
      UPDATE platform_forge_user_access
      SET is_active = false, revoked_at = now(), updated_at = now()
      WHERE club_ref = $1
        AND installation_id = $2
        AND cloud_id = $3
        AND atlassian_account_id = $4
        AND revoked_at IS NULL
      `,
      [
        membership.clubId,
        identity.installationId,
        identity.cloudId,
        accountId,
      ],
    );
    res.status(200).json({ revoked: true });
  } catch (error) {
    console.error("[forge] revoke member failed", error);
    res.status(500).json({ error: "Member revocation failed" });
  }
});

export default router;
