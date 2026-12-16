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
  ensureSquadPlayer,
  hasTestDatabase,
  type TestDatabase,
} from "../../../../db/tests/helpers.ts";
import { SessionService } from "../../services/session.service.ts";
import { AttendanceService } from "../../services/attendance.service.ts";

/**
 * Training workflow against real Postgres: create a session, record
 * bulk attendance for the squad in one transaction, and verify
 * duplicate attendance rows and cancelled-session writes are
 * rejected.
 */
describe("session + bulk attendance workflow (real Postgres)", {
  skip: hasTestDatabase ? false : SKIP_REASON,
}, () => {
  let t: TestDatabase;
  let app: PgDatabase;

  const P1 = "33333333-0000-4000-8000-0000000000a1";
  const P2 = "33333333-0000-4000-8000-0000000000a2";
  const ACTOR = "ffffffff-0000-4000-8000-000000000001";

  before(async () => {
    t = await createTestDatabase("coach-session-attendance");
    app = createPgDatabase({
      url: t.appUrl,
      max: 4,
      ssl: false,
      connectionTimeoutMs: 5000,
      statementTimeoutMs: 15_000,
      idleInTransactionTimeoutMs: 15_000,
    });
    await ensureSquadPlayer(t, CLUB_A, P1);
    await ensureSquadPlayer(t, CLUB_A, P2);
  });

  after(async () => {
    await app.close();
    await t.drop();
  });

  const withClub = <T>(
    fn: (sessions: SessionService, attendance: AttendanceService) => Promise<T>,
  ) =>
    runWithClubContext(CLUB_A, async () => {
      const db = await app.factory();
      // NoopCalendarProvider is the service default - no external
      // calendar is required for the workflow.
      return fn(new SessionService(db), new AttendanceService(db));
    });

  it("creates a session and records bulk attendance atomically", async () => {
    const result = await withClub(async (sessions, attendance) => {
      const session = await sessions.create(CLUB_A, ACTOR, {
        title: "First-team tactical session",
        sessionDate: "2026-08-10",
        startTime: "10:00",
        location: "Main pitch",
        focus: "Build-up play",
      });
      assert.equal(session.status, "planned");

      const bulk = await attendance.createBulk(CLUB_A, ACTOR, {
        sessionId: session.id,
        records: [
          { playerId: P1, status: "present" },
          { playerId: P2, status: "late", note: "Arrived late" },
        ],
      });
      return { session, bulk };
    });

    assert.equal(result.bulk.meta.created, 2);
    assert.equal(result.bulk.data.length, 2);

    const rows = await t.owner.query(
      `SELECT player_id, status FROM coach_attendance
       WHERE session_id = $1 ORDER BY player_id`,
      [result.session.id],
    );
    assert.equal(rows.rows.length, 2);
  });

  it("rejects duplicate attendance for the same session and player", async () => {
    await withClub(async (sessions, attendance) => {
      const session = await sessions.create(CLUB_A, ACTOR, {
        title: "Recovery session",
        sessionDate: "2026-08-11",
      });

      await attendance.create(CLUB_A, ACTOR, {
        sessionId: session.id,
        playerId: P1,
        status: "present",
      });

      await assert.rejects(
        attendance.create(CLUB_A, ACTOR, {
          sessionId: session.id,
          playerId: P1,
          status: "absent",
        }),
        /duplicate|already/i,
      );

      // A bulk batch containing a duplicate rolls back entirely.
      await assert.rejects(
        attendance.createBulk(CLUB_A, ACTOR, {
          sessionId: session.id,
          records: [
            { playerId: P2, status: "present" },
            { playerId: P1, status: "absent" },
          ],
        }),
        /duplicate|already/i,
      );

      const count = await t.owner.query(
        `SELECT COUNT(*)::text AS n FROM coach_attendance WHERE session_id = $1`,
        [session.id],
      );
      assert.equal(count.rows[0].n, "1");
    });
  });

  it("blocks attendance writes against a cancelled session", async () => {
    await withClub(async (sessions, attendance) => {
      const session = await sessions.create(CLUB_A, ACTOR, {
        title: "Cancelled session",
        sessionDate: "2026-08-12",
      });
      await sessions.update(CLUB_A, ACTOR, session.id, {
        status: "cancelled",
      });

      await assert.rejects(
        attendance.createBulk(CLUB_A, ACTOR, {
          sessionId: session.id,
          records: [{ playerId: P1, status: "present" }],
        }),
        /cancelled/i,
      );
    });
  });
});
