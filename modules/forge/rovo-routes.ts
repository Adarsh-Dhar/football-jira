// Scout Intelligence endpoints behind the Rovo agent actions and
// the scouting MCP tools. Read-only: every route is a GET that
// returns the allow-listed shapes produced by
// ScoutIntelligenceService - medical requests, due-diligence
// records, approvals and contract/financial terms are never exposed.
//
// Auth: a verified Forge Invocation Token identifies the Atlassian
// user; club and permissions come from that user's verified
// membership (never from the request). In non-production the MCP
// server's internal loopback token is also accepted so the MCP
// tools can call these routes.
import { Router, type Request, type Response } from "express";
import { z } from "zod";

import { DEV_CLUB_ID } from "../dev-auth.ts";
import { getDatabaseClient } from "../features/academy-youth-development/database/index.ts";
import type { SqlClient } from "../features/academy-youth-development/database/index.ts";
import {
  ScoutIntelligenceService,
} from "../features/recruitment-scouting-talent-identification/services/scout-intelligence.service.ts";
import { Permission } from "../features/recruitment-scouting-talent-identification/policies/permissions.ts";
import { hasPermission } from "../shared/permissions/index.ts";
import { runWithClubContext } from "../shared/database/context.ts";
import type { AuthPrincipal } from "../features/club-command-centre/middleware/authenticate.ts";
import { verifyForgePrincipal } from "./forge-principal.ts";
import type { ScoutingCaller } from "../features/recruitment-scouting-talent-identification/services/scouting-assignments.service.ts";

const UUID = z.uuid();

// Every Scout Intelligence route needs target + report read access;
// player comparison additionally needs shortlist read access.
const BASE_PERMISSIONS = [
  Permission.TargetsRead,
  Permission.ScoutingReportsRead,
] as const;
const COMPARE_PERMISSIONS = [
  ...BASE_PERMISSIONS,
  Permission.ShortlistsRead,
] as const;

export interface RovoRouteDeps {
  resolvePrincipal?: (token: string) => Promise<AuthPrincipal | null>;
  getService?: () => Promise<ScoutIntelligenceService>;
}

function bearerToken(req: Request): string {
  const bearer = String(req.headers.authorization ?? "");
  return bearer.toLowerCase().startsWith("bearer ")
    ? bearer.slice(7).trim()
    : "";
}

/**
 * Non-production only: the in-process MCP endpoint authenticates to
 * module routes with MCP_INTERNAL_TOKEN. Accept the same token here
 * so the scouting MCP tools can reach the curated read surface.
 */
function internalMcpPrincipal(token: string): AuthPrincipal | null {
  const internal =
    process.env.NODE_ENV !== "production"
      ? process.env.MCP_INTERNAL_TOKEN
      : undefined;
  if (!internal || token !== internal) return null;
  return {
    userId: "mcp-internal",
    clubId: DEV_CLUB_ID,
    clubIds: [DEV_CLUB_ID],
    roles: ["admin"],
    permissions: ["*"],
  };
}

async function defaultResolvePrincipal(
  token: string,
): Promise<AuthPrincipal | null> {
  const principal = token ? await verifyForgePrincipal(token) : null;
  return principal ?? internalMcpPrincipal(token);
}

let defaultServicePromise: Promise<ScoutIntelligenceService> | null = null;

function defaultGetService(): Promise<ScoutIntelligenceService> {
  defaultServicePromise ??= getDatabaseClient().then(
    (db: SqlClient) => new ScoutIntelligenceService(db),
  );
  return defaultServicePromise;
}

export function createRovoRouter(deps: RovoRouteDeps = {}) {
  const resolvePrincipal = deps.resolvePrincipal ?? defaultResolvePrincipal;
  const getService = deps.getService ?? defaultGetService;
  const router = Router();

  async function guarded(
    req: Request,
    res: Response,
    requiredPermissions: readonly string[],
    work: (
      clubId: string,
      caller: ScoutingCaller,
    ) => Promise<unknown>,
  ) {
    const token = bearerToken(req);
    const principal = token ? await resolvePrincipal(token) : null;
    if (!principal) {
      res.status(401).json({ error: "Invalid Forge Invocation Token" });
      return;
    }
    const allowed =
      Boolean(principal.clubId) &&
      requiredPermissions.every((permission) =>
        hasPermission(principal.permissions ?? [], permission),
      );
    if (!allowed) {
      res.status(403).json({ error: "No SCOUT DESK access for this club" });
      return;
    }
    try {
      const data = await runWithClubContext(
        principal.clubId!,
        () =>
          work(principal.clubId!, {
            userId: principal.userId,
            permissions: principal.permissions ?? [],
          }),
        principal.userId,
      );
      res.json({ data });
    } catch (e) {
      res
        .status(400)
        .json({ error: e instanceof Error ? e.message : "Request failed" });
    }
  }

  const listQuery = z.object({
    search: z.string().trim().max(200).optional(),
    position: z.string().trim().max(100).optional(),
    status: z.string().trim().max(50).optional(),
    scoutId: z.string().trim().max(100).optional(),
    page: z.coerce.number().int().min(1).optional(),
    pageSize: z.coerce.number().int().min(1).max(100).optional(),
  });

  router.get("/rovo/scouting-targets", (req, res) =>
    guarded(req, res, BASE_PERMISSIONS, async (club) => {
      const query = listQuery.parse(req.query);
      return (await getService()).listTargets(club, {
        search: query.search,
        position: query.position,
        status: query.status,
        page: query.page,
        pageSize: query.pageSize,
      });
    }));

  // Forge actions pass inputs as query parameters on GET requests,
  // so the target id arrives as ?targetId= (the MCP tool uses the
  // same shape).
  router.get("/rovo/player-profile", (req, res) =>
    guarded(req, res, BASE_PERMISSIONS, async (club, caller) => {
      const targetId = UUID.parse(String(req.query.targetId ?? ""));
      return (await getService()).getPlayerProfile(club, targetId, caller);
    }));

  router.get("/rovo/assignments", (req, res) =>
    guarded(req, res, BASE_PERMISSIONS, async (club, caller) => {
      const query = listQuery.parse(req.query);
      return (await getService()).listAssignments(
        club,
        {
          status: query.status,
          scoutId: query.scoutId,
          page: query.page,
          pageSize: query.pageSize,
        },
        caller,
      );
    }));

  router.get("/rovo/scouting-reports", (req, res) =>
    guarded(req, res, BASE_PERMISSIONS, async (club, caller) => {
      const query = z
        .object({ targetId: UUID.optional() })
        .parse(req.query);
      return (await getService()).getScoutingReports(
        club,
        query.targetId,
        caller,
      );
    }));

  router.get("/rovo/compare-players", (req, res) =>
    guarded(req, res, COMPARE_PERMISSIONS, async (club, caller) => {
      const raw = req.query.targetIds;
      const values = Array.isArray(raw) ? raw : [raw];
      const targetIds = values
        .flatMap((v) => String(v ?? "").split(","))
        .map((v) => v.trim())
        .filter(Boolean)
        .map((v) => UUID.parse(v));
      return (await getService()).comparePlayers(club, targetIds, caller);
    }));

  router.get("/rovo/pipeline-summary", (req, res) =>
    guarded(req, res, BASE_PERMISSIONS, async (club) =>
      (await getService()).getPipelineSummary(club),
    ));

  return router;
}

const router = createRovoRouter();
export default router;
