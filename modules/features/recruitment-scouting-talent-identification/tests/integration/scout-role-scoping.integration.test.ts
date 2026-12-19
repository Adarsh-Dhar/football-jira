import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  createPgDatabase,
  runWithClubContext,
  type PgDatabase,
} from "../../../../shared/database/index.ts";
import {
  CLUB_A,
  SKIP_REASON,
  createTestDatabase,
  hasTestDatabase,
  type TestDatabase,
} from "../../../../db/tests/helpers.ts";
import {
  hasPermission,
  permissionsForRoles,
} from "../../../../shared/permissions/index.ts";
import { ScoutingAssignmentsService } from "../../services/scouting-assignments.service.ts";
import type { ScoutingCaller } from "../../services/scouting-assignments.service.ts";
import { ScoutIntelligenceService } from "../../services/scout-intelligence.service.ts";
import { TargetsService } from "../../services/targets.service.ts";
import {
  configureAuthorization,
  requirePermission,
} from "../../middleware/index.ts";
import { HttpError } from "../../errors/app-error.ts";
import { Permission } from "../../policies/permissions.ts";

/**
 * Phase 11 scout role against real Postgres: the `scout` bundle
 * resolves through permissionsForRoles exactly as forge-principal
 * expands it at login, the assignments service scopes the list to
 * the caller's linked staff record, and the route guard answers
 * 403 for the manage permission a scout does not hold.
 */
describe("scout role scoping (real Postgres)", {
  skip: hasTestDatabase ? false : SKIP_REASON,
}, () => {
  let t: TestDatabase;
  let app: PgDatabase;

  const SCOUT_USER = "ffffffff-0000-4000-8000-0000000000c1";
  const OTHER_USER = "ffffffff-0000-4000-8000-0000000000c2";
  const SCOUT_STAFF = "55555555-0000-4000-8000-0000000000c1";
  const OTHER_STAFF = "55555555-0000-4000-8000-0000000000c2";
  const ACTOR = "ffffffff-0000-4000-8000-000000000001";

  // What verifyForgePrincipal puts on req.auth.permissions for a
  // member whose only role is "scout".
  const scoutPermissions = permissionsForRoles(["scout"]);
  const scoutCaller: ScoutingCaller = {
    userId: SCOUT_USER,
    permissions: scoutPermissions,
  };

  before(async () => {
    t = await createTestDatabase("scout-role-scoping");
    app = createPgDatabase({
      url: t.appUrl,
      max: 4,
      ssl: false,
      connectionTimeoutMs: 5000,
      statementTimeoutMs: 15_000,
      idleInTransactionTimeoutMs: 15_000,
    });

    // Mirror the production checker (dev-auth.ts): wildcard-aware
    // hasPermission over the principal's effective grants.
    configureAuthorization((principal, permission) =>
      hasPermission(principal.permissions, permission),
    );

    await t.owner.query(
      `INSERT INTO hr_staff (id, club_id, full_name, job_title) VALUES
         ($1, $3, 'Field Scout', 'Scout'),
         ($2, $3, 'Other Scout', 'Scout')`,
      [SCOUT_STAFF, OTHER_STAFF, CLUB_A],
    );
    await t.owner.query(
      `INSERT INTO recruit_scout_accounts (club_id, staff_id, user_id) VALUES
         ($1, $2, $3),
         ($1, $4, $5)`,
      [CLUB_A, SCOUT_STAFF, SCOUT_USER, OTHER_STAFF, OTHER_USER],
    );
  });

  after(async () => {
    await app.close();
    await t.drop();
  });

  const withClub = <T>(
    fn: (service: ScoutingAssignmentsService) => Promise<T>,
  ) =>
    runWithClubContext(CLUB_A, async () => {
      const db = await app.factory();
      return fn(new ScoutingAssignmentsService(db));
    });

  const withServices = <T>(
    fn: (services: {
      targets: TargetsService;
      assignments: ScoutingAssignmentsService;
      intelligence: ScoutIntelligenceService;
    }) => Promise<T>,
  ) =>
    runWithClubContext(CLUB_A, async () => {
      const db = await app.factory();
      return fn({
        targets: new TargetsService(db),
        assignments: new ScoutingAssignmentsService(db),
        intelligence: new ScoutIntelligenceService(db),
      });
    });

  /** Runs an express guard the way the router does and returns the
   * error passed to next() (undefined when the request is allowed). */
  function runGuard(
    guard: ReturnType<typeof requirePermission>,
    permissions: string[],
  ): Promise<unknown> {
    return new Promise((resolve) => {
      guard(
        { auth: { userId: SCOUT_USER, permissions } } as never,
        {} as never,
        (err?: unknown) => resolve(err),
      );
    });
  }

  it("lists only the scout's own assignments", async () => {
    await withClub(async (service) => {
      await service.create(CLUB_A, ACTOR, {
        title: "Mine - evaluate winger",
        scoutId: SCOUT_STAFF,
      });
      await service.create(CLUB_A, ACTOR, {
        title: "Theirs - evaluate striker",
        scoutId: OTHER_STAFF,
      });
    });

    const mine = await withClub((service) =>
      service.list(CLUB_A, {}, scoutCaller),
    );
    assert.equal(mine.meta.total, 1);
    assert.equal(mine.data[0]!.title, "Mine - evaluate winger");

    // A manager (head_scout bundle) still sees the whole club list.
    const manager = await withClub((service) =>
      service.list(CLUB_A, {}, {
        userId: OTHER_USER,
        permissions: permissionsForRoles(["head_scout"]),
      }),
    );
    assert.equal(manager.meta.total, 2);
  });

  it("passes the read guard but answers 403 on the manage guard", async () => {
    const readGuard = requirePermission(Permission.ScoutingAssignmentsRead);
    const manageGuard = requirePermission(
      Permission.ScoutingAssignmentsManage,
    );

    const readError = await runGuard(readGuard, scoutPermissions);
    assert.equal(readError, undefined);

    const manageError = await runGuard(manageGuard, scoutPermissions);
    assert.ok(manageError instanceof HttpError);
    assert.equal((manageError as HttpError).status, 403);
  });

  it("scopes player-profile assignments to the caller's own work", async () => {
    // A target with one assignment booked to each scout. The
    // Rovo/MCP player-profile read must apply the same ownership
    // rule as the Assignments screen: Scout A never sees Scout B's
    // assignment metadata.
    const { targetId } = await withServices(async ({ targets, assignments }) => {
      const target = await targets.create(CLUB_A, ACTOR, {
        title: "Scoped profile target",
        position: "CM",
      });
      await assignments.create(CLUB_A, ACTOR, {
        title: "Mine - profile watch",
        scoutId: SCOUT_STAFF,
        targetId: target.id,
      });
      await assignments.create(CLUB_A, ACTOR, {
        title: "Theirs - profile watch",
        scoutId: OTHER_STAFF,
        targetId: target.id,
      });
      return { targetId: target.id };
    });

    const scoutProfile = await withServices(({ intelligence }) =>
      intelligence.getPlayerProfile(CLUB_A, targetId, scoutCaller),
    );
    assert.equal(scoutProfile.assignments.length, 1);
    assert.equal(scoutProfile.assignments[0]!.title, "Mine - profile watch");
    assert.equal(
      scoutProfile.assignments.some((a) => a.title.includes("Theirs")),
      false,
    );

    // A reviewer (head_scout bundle holds assignments.manage) still
    // sees every assignment on the player.
    const managerProfile = await withServices(({ intelligence }) =>
      intelligence.getPlayerProfile(CLUB_A, targetId, {
        userId: OTHER_USER,
        permissions: permissionsForRoles(["head_scout"]),
      }),
    );
    assert.equal(managerProfile.assignments.length, 2);
  });
});
