import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  createPgDatabase,
  runWithClubContext,
  type PgDatabase,
} from "../../../../shared/database/index.ts";
import {
  CLUB_A,
  CLUB_B,
  SKIP_REASON,
  createTestDatabase,
  hasTestDatabase,
  type TestDatabase,
} from "../../../../db/tests/helpers.ts";
import { ShortlistsService } from "../../services/shortlists.service.ts";
import { TargetsService } from "../../services/targets.service.ts";
import { RECRUIT_ERROR_CODES } from "../../errors/index.ts";
import { Permission } from "../../policies/permissions.ts";

/**
 * Shortlist membership and report-based comparison against real
 * Postgres: composite foreign keys, uniqueness, cascades, club
 * isolation through RLS, and the compare query's author scoping.
 */
describe("shortlist membership + comparison (real Postgres)", {
  skip: hasTestDatabase ? false : SKIP_REASON,
}, () => {
  let t: TestDatabase;
  let app: PgDatabase;

  const ACTOR = "ffffffff-0000-4000-8000-000000000001";
  const SCOUT_A = "ffffffff-0000-4000-8000-0000000000a1";
  const SCOUT_B = "ffffffff-0000-4000-8000-0000000000b1";
  const STAFF_A = "55555555-0000-4000-8000-0000000000a1";
  let shortlistId = "";
  let p1 = "";
  let p2 = "";
  let outsider = "";

  before(async () => {
    t = await createTestDatabase("shortlist-membership");
    app = createPgDatabase({
      url: t.appUrl, max: 4, ssl: false, connectionTimeoutMs: 5000,
      statementTimeoutMs: 15_000, idleInTransactionTimeoutMs: 15_000,
    });
  });
  after(async () => {
    await app.close();
    await t.drop();
  });

  const withClub = <T>(clubId: string, fn: (s: ShortlistsService, tg: TargetsService) => Promise<T>) =>
    runWithClubContext(clubId, async () => {
      const db = await app.factory();
      return fn(new ShortlistsService(db), new TargetsService(db));
    });

  async function expectCode(p: Promise<unknown>, code: string) {
    await assert.rejects(p, (e: unknown) => (e as { code?: string }).code === code);
  }

  it("adds players, keeps membership idempotent and lists member details", async () => {
    await withClub(CLUB_A, async (s, tg) => {
      shortlistId = (await s.create(CLUB_A, ACTOR, { title: "Right wingers", position: "RW" })).id;
      p1 = (await tg.create(CLUB_A, ACTOR, { title: "Player One", position: "RW", currentClub: "Ajax" })).id;
      p2 = (await tg.create(CLUB_A, ACTOR, { title: "Player Two", position: "RW" })).id;
    });
    outsider = await withClub(CLUB_B, async (_s, tg) =>
      (await tg.create(CLUB_B, ACTOR, { title: "Other club player" })).id,
    );

    await withClub(CLUB_A, async (s) => {
      assert.equal((await s.addTarget(CLUB_A, ACTOR, shortlistId, { targetId: p1, note: "Saw him live" })).created, true);
      assert.equal((await s.addTarget(CLUB_A, ACTOR, shortlistId, { targetId: p1 })).created, false);
      await s.addTarget(CLUB_A, ACTOR, shortlistId, { targetId: p2 });
      const members = await s.listTargets(CLUB_A, shortlistId);
      assert.deepEqual(members.data.map((m) => m.name), ["Player One", "Player Two"]);
      assert.equal(members.data[0]!.currentClub, "Ajax");
      assert.equal(members.data[0]!.note, "Saw him live");
      const rw = await s.listTargets(CLUB_A, shortlistId, { position: "rw" });
      assert.equal(rw.meta.total, 2);
      const cb = await s.listTargets(CLUB_A, shortlistId, { position: "CB" });
      assert.equal(cb.meta.total, 0);
    });
  });

  it("filters shortlists by position", async () => {
    await withClub(CLUB_A, async (s) => {
      await s.create(CLUB_A, ACTOR, { title: "Centre backs", position: "CB" });
      const rw = await s.list(CLUB_A, { position: "rw" });
      assert.deepEqual(rw.data.map((x) => x.title), ["Right wingers"]);
    });
  });

  it("refuses another club's player and hides the shortlist from other clubs", async () => {
    await withClub(CLUB_A, async (s) => {
      await expectCode(s.addTarget(CLUB_A, ACTOR, shortlistId, { targetId: outsider }), RECRUIT_ERROR_CODES.TARGETS_NOT_FOUND);
    });
    await withClub(CLUB_B, async (s) => {
      await expectCode(s.listTargets(CLUB_B, shortlistId), RECRUIT_ERROR_CODES.SHORTLISTS_NOT_FOUND);
    });
    // The composite foreign key blocks a cross-club row even if the service were bypassed.
    await assert.rejects(
      t.owner.query(
        `INSERT INTO recruit_shortlist_targets (club_id, shortlist_id, target_id) VALUES ($1, $2, $3)`,
        [CLUB_A, shortlistId, outsider],
      ),
      /foreign key/i,
    );
  });

  it("compares only submitted reports and scopes non-reviewers to their own", async () => {
    await t.owner.query(`INSERT INTO hr_staff (id, club_id, full_name, job_title) VALUES ($1, $2, 'Alex Scout', 'Scout')`, [STAFF_A, CLUB_A]);
    await t.owner.query(`INSERT INTO recruit_scout_accounts (club_id, staff_id, user_id) VALUES ($1, $2, $3)`, [CLUB_A, STAFF_A, SCOUT_A]);
    const ins = (target: string, author: string, status: string, rec: string, passing: number) =>
      t.owner.query(
        `INSERT INTO recruit_scouting_reports
           (club_id, title, target_id, author_id, status, recommendation, confidence, passing, summary, submitted_at)
         VALUES ($1, 'Report', $2, $3, $4, $5, 'high', $6, 's', now())`,
        [CLUB_A, target, author, status, rec, passing],
      );
    await ins(p1, SCOUT_A, "submitted", "recommend", 9);
    await ins(p1, SCOUT_B, "submitted", "do_not_recommend", 5);
    await ins(p1, SCOUT_A, "draft", "recommend", 10);
    await ins(p2, SCOUT_A, "submitted", "monitor", 6);

    await withClub(CLUB_A, async (s) => {
      const reviewer = { userId: ACTOR, permissions: [Permission.ScoutingReportsManage] };
      const { data } = await s.compare(CLUB_A, shortlistId, [p1, p2], reviewer);
      const one = data.players.find((p) => p.targetId === p1)!;
      assert.equal(one.reportCount, 2); // draft excluded
      assert.equal(one.ratings.passing.average, 7);
      assert.equal(one.conflict, true);
      assert.ok(one.reports.some((r) => r.authorName === "Alex Scout"));
      assert.deepEqual(data.leaders.passing, [p1]);

      const scoutB = { userId: SCOUT_B, permissions: [Permission.ScoutingReportsSubmit] };
      const mine = await s.compare(CLUB_A, shortlistId, [p1, p2], scoutB);
      assert.equal(mine.data.allScoutsIncluded, false);
      assert.equal(mine.data.players.find((p) => p.targetId === p1)!.reportCount, 1);
      assert.equal(mine.data.players.find((p) => p.targetId === p2)!.reportCount, 0);
    });
  });

  it("removes members, blocks changes once closed, and cascades with the shortlist", async () => {
    await withClub(CLUB_A, async (s) => {
      await s.removeTarget(CLUB_A, ACTOR, shortlistId, p2);
      assert.equal((await s.listTargets(CLUB_A, shortlistId)).meta.total, 1);
      await expectCode(s.removeTarget(CLUB_A, ACTOR, shortlistId, p2), RECRUIT_ERROR_CODES.SHORTLISTS_TARGET_NOT_FOUND);
      await s.update(CLUB_A, ACTOR, shortlistId, { status: "closed" });
      await expectCode(s.addTarget(CLUB_A, ACTOR, shortlistId, { targetId: p2 }), RECRUIT_ERROR_CODES.SHORTLISTS_CLOSED);
    });
    await t.owner.query(`DELETE FROM recruit_shortlists WHERE id = $1`, [shortlistId]);
    const left = await t.owner.query(`SELECT 1 FROM recruit_shortlist_targets WHERE shortlist_id = $1`, [shortlistId]);
    assert.equal(left.rows.length, 0);
  });
});
