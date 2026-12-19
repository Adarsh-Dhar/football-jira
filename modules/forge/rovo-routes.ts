// Read-only / preview-only endpoints behind the Rovo agent actions and
// the Rovo MCP tools. ONE implementation serves both: the manifest's
// `action` modules point here and `rovo:mcp` re-exposes those actions.
//
// The FIT identifies the Atlassian user; the club and permissions are
// resolved from that user's verified membership (never from the
// request). Most operations need impact.action-plans.read; fixture
// readiness also needs the fixture/matchweek read grants because it
// now includes matchweek tasks and departmental sign-offs.
import { Router, type Request, type Response } from "express";
import { z } from "zod";

import { getMatchdayOpsReadService } from "../features/change-impact-engine/services/matchday-ops-read.service.ts";
import { runWithClubContext } from "../shared/database/context.ts";
import { hasPermission } from "../shared/permissions/index.ts";
import { verifyForgePrincipal } from "./forge-principal.ts";

const router = Router();
const UUID = z.uuid();

export const MATCHDAY_OPS_PERMISSION = "impact.action-plans.read";

// Fixture readiness now combines impact action plans with matchweek
// tasks and departmental sign-offs, so it requires the read grants
// for every source it reports.
export const FIXTURE_READINESS_PERMISSIONS = [
  MATCHDAY_OPS_PERMISSION,
  "fixt.fixtures.read",
  "fixt.matchweeks.read",
  "fixt.matchweek-tasks.read",
  "fixt.matchweek-signoffs.read",
] as const;

export function hasMatchdayOpsAccess<
  T extends { clubId?: string; permissions?: readonly string[] },
>(principal: T | null): principal is T & { clubId: string } {
  return Boolean(
    principal?.clubId &&
      hasPermission(principal.permissions, MATCHDAY_OPS_PERMISSION),
  );
}

async function guarded(
  req: Request,
  res: Response,
  work: (clubId: string) => Promise<unknown>,
  requiredPermissions: readonly string[] = [MATCHDAY_OPS_PERMISSION],
) {
  const bearer = String(req.headers.authorization ?? "");
  const token = bearer.toLowerCase().startsWith("bearer ") ? bearer.slice(7).trim() : "";
  const principal = token ? await verifyForgePrincipal(token) : null;
  if (!principal) {
    res.status(401).json({ error: "Invalid Forge Invocation Token" });
    return;
  }
  // Permissions are wildcard-aware: an admin membership resolves to
  // the literal "*" grant, which must satisfy these checks just like
  // explicit grants or "impact.*" / "fixt.*.read" style wildcards.
  const allowed =
    Boolean(principal.clubId) &&
    requiredPermissions.every((permission) =>
      hasPermission(principal.permissions, permission),
    );
  if (!allowed) {
    res.status(403).json({ error: "No MATCHDAY CONTROL access for this club" });
    return;
  }
  try {
    const data = await runWithClubContext(
      principal.clubId!,
      () => work(principal.clubId!),
      principal.userId,
    );
    res.json({ data });
  } catch (e) {
    res.status(400).json({ error: e instanceof Error ? e.message : "Request failed" });
  }
}

const input = <T extends z.ZodType>(schema: T, req: Request) =>
  schema.parse(req.body?.payload ?? req.body ?? {});

router.post("/rovo/list-fixtures", (req, res) =>
  guarded(req, res, async (club) =>
    (await getMatchdayOpsReadService()).listFixtures(
      club, input(z.object({ limit: z.number().int().optional() }), req).limit)));

router.post("/rovo/fixture-readiness", (req, res) =>
  guarded(req, res, async (club) =>
    (await getMatchdayOpsReadService()).fixtureReadiness(
      club, input(z.object({ fixtureId: UUID }), req).fixtureId),
    FIXTURE_READINESS_PERMISSIONS));

router.post("/rovo/fixture-change-history", (req, res) =>
  guarded(req, res, async (club) =>
    (await getMatchdayOpsReadService()).changeHistory(
      club, input(z.object({ fixtureId: UUID }), req).fixtureId)));

router.post("/rovo/preview-change-impact", (req, res) =>
  guarded(req, res, async (club) =>
    (await getMatchdayOpsReadService()).previewChangeImpact(
      club,
      input(z.object({
        fixtureId: UUID,
        changeType: z.string().trim().min(1).max(100),
        title: z.string().trim().max(200).optional(),
      }), req))));

router.post("/rovo/list-operational-actions", (req, res) =>
  guarded(req, res, async (club) =>
    (await getMatchdayOpsReadService()).listActions(
      club,
      input(z.object({
        fixtureId: UUID.optional(),
        status: z.enum(["open", "in_progress", "waiting", "done", "cancelled"]).optional(),
        overdueOnly: z.boolean().optional(),
      }), req))));

router.post("/rovo/department-readiness", (req, res) =>
  guarded(req, res, async (club) =>
    (await getMatchdayOpsReadService()).departmentReadiness(
      club, input(z.object({ fixtureId: UUID }), req).fixtureId),
    FIXTURE_READINESS_PERMISSIONS));

export default router;
