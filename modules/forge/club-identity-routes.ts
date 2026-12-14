// Forge identity and club-linking routes, mounted at /forge.
//
// These endpoints are the only way an Atlassian account becomes a
// MATCHDAY OS user. Every request must carry a valid Forge
// Invocation Token; the (installation, cloud, account) triple used
// for provisioning always comes from the verified token claims,
// never from request input.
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

const ADMIN_ROLE = "admin";
const ADMIN_PERMISSIONS = ["*"];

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
    ORDER BY created_at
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

/** The directory read policy exposes only id/name/slug, which is
 * what the linking screen needs. */
async function listClubDirectory(): Promise<ClubRow[]> {
  const db = await getDatabaseClient();
  const result = await db.query<ClubRow>(
    `SELECT id, name, slug FROM clubs ORDER BY name`,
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
    // Clubs the user could link to. Only meaningful while
    // needsProvisioning is true.
    directory: clubs.length === 0 ? await listClubDirectory() : [],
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
): Promise<void> {
  const db = await getDatabaseClient();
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
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, true)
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
      [ADMIN_ROLE],
      ADMIN_PERMISSIONS,
    ],
  );
}

// POST /forge/claim-club - links the verified Atlassian account to
// a club and makes it the club administrator. Either clubId (an
// existing club from the directory) or name (create a new club)
// must be supplied.
router.post("/claim-club", async (req, res) => {
  try {
    const identity = await requireIdentity(req, res);
    if (!identity) return;

    const existing = (await listAccessRows(identity)).some(
      (row) => row.is_active,
    );
    if (existing) {
      res.status(409).json({
        error: "This Atlassian account is already linked to a club",
      });
      return;
    }

    const db = await getDatabaseClient();
    const body = (req.body ?? {}) as {
      clubId?: unknown;
      name?: unknown;
    };

    let clubId: string;

    if (typeof body.clubId === "string" && body.clubId.trim()) {
      const clubUuid = body.clubId.trim();
      const found = await db.query<{ id: string }>(
        `SELECT id FROM clubs WHERE id = $1`,
        [clubUuid],
      );
      if (found.rows.length === 0) {
        res.status(404).json({ error: "Club not found" });
        return;
      }
      clubId = found.rows[0]!.id;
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
      const base = slugify(name);
      let created: ClubRow | null = null;
      for (let attempt = 0; attempt < 5 && !created; attempt += 1) {
        const slug =
          attempt === 0 ? base : `${base}-${attempt + 1}`;
        try {
          const result = await db.query<ClubRow>(
            `INSERT INTO clubs (name, slug)
             VALUES ($1, $2)
             RETURNING id, name, slug`,
            [name, slug],
          );
          created = result.rows[0] ?? null;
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

    await insertAccessRow(identity, clubId);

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

export default router;
