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
import { appendFileSync } from "node:fs";
import { Router, type Request, type Response } from "express";
import { z } from "zod";

import { DEV_CLUB_ID } from "../dev-auth.ts";
import { getDatabaseClient } from "../features/academy-youth-development/database/index.ts";
import type { SqlClient } from "../features/academy-youth-development/database/index.ts";
import {
  ScoutIntelligenceService,
} from "../features/recruitment-scouting-talent-identification/services/scout-intelligence.service.ts";
import { Permission } from "../features/recruitment-scouting-talent-identification/policies/permissions.ts";
import { Permission as SeasonPermission } from "../features/season-planning-long-term-strategy/policies/permissions.ts";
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
const SHORTLIST_PERMISSIONS = [
  Permission.TargetsRead,
  Permission.ShortlistsRead,
] as const;
// Positional analysis reads approved squad plans, so it needs the
// season squad-plans read grant in addition to recruitment reads.
const POSITION_PERMISSIONS = [
  Permission.TargetsRead,
  Permission.ShortlistsRead,
  SeasonPermission.SquadPlansRead,
] as const;
// SCOUT DESK v27 read surfaces: statistics need external-player
// read, observations/videos need their own read grants. Service
// layer still scopes rows to the caller.
const STATISTICS_PERMISSIONS = [
  Permission.TargetsRead,
  Permission.ExternalPlayersRead,
] as const;
const OBSERVATIONS_PERMISSIONS = [
  Permission.TargetsRead,
  Permission.ScoutObservationsRead,
] as const;
const VIDEOS_PERMISSIONS = [
  Permission.TargetsRead,
  Permission.ScoutVideosRead,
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

  // Temporary diagnostics: log every request that reaches the Forge
  // router so remote (agent) calls can be traced even when they
  // fail before auth.
  router.use((req, _res, next) => {
    try {
      const body =
        req.method === "POST" && req.body && typeof req.body === "object"
          ? ` body=${JSON.stringify(req.body).slice(0, 500)}`
          : "";
      appendFileSync(
        "/tmp/matchday-rovo-errors.log",
        `${new Date().toISOString()} IN ${req.method} ${req.originalUrl} auth=${req.headers.authorization ? "yes" : "no"}${body}\n`,
      );
    } catch { /* ignore */ }
    next();
  });

  /**
   * Forge remote agent invocations arrive as POST with the action
   * inputs in the JSON body (actionVerb GET is only a hint about
   * read-only semantics). Accept both verbs and read parameters
   * from the query string and/or the body, unwrapping the common
   * `inputs`/`arguments` envelopes.
   */
  function inputParams(req: Request): Record<string, unknown> {
    const merged: Record<string, unknown> = {
      ...(req.query as Record<string, unknown>),
    };
    const body = req.body;
    if (body && typeof body === "object" && !Array.isArray(body)) {
      const record = body as Record<string, unknown>;
      for (const wrapper of ["inputs", "arguments", "input", "params"]) {
        const inner = record[wrapper];
        if (inner && typeof inner === "object" && !Array.isArray(inner)) {
          Object.assign(merged, inner as Record<string, unknown>);
        }
      }
      for (const [key, value] of Object.entries(record)) {
        if (!["inputs", "arguments", "input", "params"].includes(key)) {
          merged[key] = value;
        }
      }
    }
    return merged;
  }

  const onRead = (
    path: string,
    requiredPermissions: readonly string[],
    work: (
      clubId: string,
      caller: ScoutingCaller,
      params: Record<string, unknown>,
    ) => Promise<unknown>,
  ) => {
    const handler = (req: Request, res: Response) =>
      guarded(req, res, requiredPermissions, (clubId, caller) =>
        work(clubId, caller, inputParams(req)),
      );
    router.get(path, handler);
    router.post(path, handler);
  };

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
    let principal: AuthPrincipal | null = null;
    try {
      principal = token ? await resolvePrincipal(token) : null;
    } catch (e) {
      try {
        appendFileSync(
          "/tmp/matchday-rovo-errors.log",
          `${new Date().toISOString()} ${req.method} ${req.originalUrl} :: principal-resolution threw ${e instanceof Error ? `${e.name}: ${e.message}` : String(e)}\n${e instanceof Error ? (e.stack ?? "") : ""}\n\n`,
        );
      } catch { /* ignore */ }
      res.status(500).json({ error: "Principal resolution failed" });
      return;
    }
    if (!principal) {
      try {
        appendFileSync(
          "/tmp/matchday-rovo-errors.log",
          `${new Date().toISOString()} ${req.method} ${req.originalUrl} :: 401 no-principal (token=${token ? "present" : "absent"})\n\n`,
        );
      } catch { /* ignore */ }
      res.status(401).json({ error: "Invalid Forge Invocation Token" });
      return;
    }
    const allowed =
      Boolean(principal.clubId) &&
      requiredPermissions.every((permission) =>
        hasPermission(principal.permissions ?? [], permission),
      );
    if (!allowed) {
      try {
        appendFileSync(
          "/tmp/matchday-rovo-errors.log",
          `${new Date().toISOString()} ${req.method} ${req.originalUrl} :: 403 club=${principal.clubId} perms=${(principal.permissions ?? []).length}\n\n`,
        );
      } catch { /* ignore */ }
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
      // Temporary diagnostics: persist the real failure so remote
      // (Forge agent) 400s can be inspected without terminal access.
      try {
        appendFileSync(
          "/tmp/matchday-rovo-errors.log",
          `${new Date().toISOString()} ${req.method} ${req.originalUrl} ` +
            `club=${principal.clubId} :: ${e instanceof Error ? `${e.name}: ${e.message}` : String(e)}\n` +
            `${e instanceof Error ? (e.stack ?? "") : ""}\n\n`,
        );
      } catch {
        // logging must never break the response path
      }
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

  onRead("/rovo/scouting-targets", BASE_PERMISSIONS, async (club, _caller, params) => {
    const query = listQuery.parse(params);
    return (await getService()).listTargets(club, {
      search: query.search,
      position: query.position,
      status: query.status,
      page: query.page,
      pageSize: query.pageSize,
    });
  });

  // Forge actions pass inputs as parameters on the request
  // (query for GET, JSON body for POST), so the target id arrives
  // as targetId (the MCP tool uses the same shape).
  onRead("/rovo/player-profile", BASE_PERMISSIONS, async (club, caller, params) => {
    const targetId = UUID.parse(String(params.targetId ?? ""));
    return (await getService()).getPlayerProfile(club, targetId, caller);
  });

  onRead("/rovo/assignments", BASE_PERMISSIONS, async (club, caller, params) => {
    const query = listQuery.parse(params);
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
  });

  onRead("/rovo/scouting-reports", BASE_PERMISSIONS, async (club, caller, params) => {
    const query = z
      .object({ targetId: UUID.optional() })
      .parse(params);
    return (await getService()).getScoutingReports(
      club,
      query.targetId,
      caller,
    );
  });

  onRead("/rovo/compare-players", COMPARE_PERMISSIONS, async (club, caller, params) => {
    const raw = params.targetIds;
    const values = Array.isArray(raw) ? raw : [raw];
    const targetIds = values
      .flatMap((v) => String(v ?? "").split(","))
      .map((v) => v.trim())
      .filter(Boolean)
      .map((v) => UUID.parse(v));
    return (await getService()).comparePlayers(club, targetIds, caller);
  });

  // Shortlist membership is recruitment-decision data, so it needs
  // target + shortlist read grants but not report-manage rights.
  onRead("/rovo/scouting-shortlist", SHORTLIST_PERMISSIONS, async (club, _caller, params) => {
    const query = z
      .object({
        shortlistId: UUID.optional(),
        search: z.string().trim().max(200).optional(),
        position: z.string().trim().max(100).optional(),
        status: z.string().trim().max(50).optional(),
        page: z.coerce.number().int().min(1).optional(),
        pageSize: z.coerce.number().int().min(1).max(100).optional(),
      })
      .parse(params);
    return (await getService()).getScoutShortlist(club, query);
  });

  onRead("/rovo/positional-analysis", POSITION_PERMISSIONS, async (club, _caller, params) => {
    const query = z
      .object({ position: z.string().trim().max(100).optional() })
      .parse(params);
    return (await getService()).getPositionalAnalysis(club, query);
  });

  onRead("/rovo/pipeline-summary", BASE_PERMISSIONS, async (club) =>
    (await getService()).getPipelineSummary(club),
  );

  const targetIdParam = (params: Record<string, unknown>) =>
    UUID.parse(String(params.targetId ?? ""));

  onRead("/rovo/player-statistics", STATISTICS_PERMISSIONS, async (club, caller, params) =>
    (await getService()).getPlayerStatistics(club, targetIdParam(params), caller),
  );

  onRead("/rovo/player-observations", OBSERVATIONS_PERMISSIONS, async (club, caller, params) =>
    (await getService()).getPlayerObservations(club, targetIdParam(params), caller),
  );

  onRead("/rovo/player-videos", VIDEOS_PERMISSIONS, async (club, caller, params) =>
    (await getService()).getPlayerVideos(club, targetIdParam(params), caller),
  );

  return router;
}

const router = createRovoRouter();
export default router;
