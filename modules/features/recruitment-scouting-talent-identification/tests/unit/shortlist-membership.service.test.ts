import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type {
  QueryResult,
  SqlClient,
} from "../../../academy-youth-development/database/database.types.ts";
import { ShortlistsService } from "../../services/shortlists.service.ts";
import { RECRUIT_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";
import { Permission } from "../../policies/permissions.ts";

type Row = Record<string, unknown>;
const CLUB = "club-1";
const OTHER_CLUB = "club-2";

/** Minimal scripted client for the membership / comparison statements. */
class MembershipDb implements SqlClient {
  shortlists: Row[] = [{ id: "sl-1", club_id: CLUB, title: "Wingers", status: "open", created_at: "2026-01-01", updated_at: "2026-01-01" }];
  targets: Row[] = [
    { id: "t-1", club_id: CLUB, title: "Player One", position: "RW", status: "discovered" },
    { id: "t-2", club_id: CLUB, title: "Player Two", position: "LW", status: "monitoring" },
    { id: "t-3", club_id: CLUB, title: "Player Three", position: "RW", status: "discovered" },
    { id: "t-x", club_id: OTHER_CLUB, title: "Other Club Player", position: "RW", status: "discovered" },
  ];
  members: Row[] = [];
  reports: Row[] = [];
  outbox: Row[] = [];
  readonly reportQueries: { text: string; params: unknown[] }[] = [];

  async query<T = Row>(text: string, params: unknown[] = []): Promise<QueryResult<T>> {
    const sql = text.replace(/\s+/g, " ").trim();
    const ok = (rows: Row[]) => ({ rows: rows as T[], rowCount: rows.length });
    if (/^(BEGIN|COMMIT|ROLLBACK)/.test(sql)) return ok([]);

    if (sql.startsWith("SELECT * FROM recruit_shortlists")) {
      return ok(this.shortlists.filter((r) => r.club_id === params[0] && r.id === params[1]));
    }
    if (sql.startsWith("SELECT * FROM recruit_targets") || sql.includes("FROM recruit_targets r LEFT JOIN squad_players p")) {
      return ok(this.targets.filter((r) => r.club_id === params[0] && r.id === params[1]));
    }
    if (sql.startsWith("INSERT INTO recruit_shortlist_targets")) {
      const [club, shortlist, target, by, note] = params as string[];
      if (this.members.some((m) => m.shortlist_id === shortlist && m.target_id === target)) return ok([]);
      const row = { id: `m-${this.members.length + 1}`, club_id: club, shortlist_id: shortlist, target_id: target, added_by: by, note, created_at: "2026-02-01" };
      this.members.push(row);
      return ok([row]);
    }
    if (sql.startsWith("INSERT INTO recruit_event_outbox")) {
      this.outbox.push({ params });
      return ok([{ id: "o-1" }]);
    }
    if (sql.startsWith("DELETE FROM recruit_shortlist_targets")) {
      const [club, shortlist, target] = params;
      const before = this.members.length;
      this.members = this.members.filter((m) => !(m.club_id === club && m.shortlist_id === shortlist && m.target_id === target));
      return { rows: [], rowCount: before - this.members.length } as QueryResult<T>;
    }
    if (sql.includes("FROM recruit_shortlist_targets st JOIN recruit_targets t")) {
      let rows = this.members.filter((m) => m.club_id === params[0] && m.shortlist_id === params[1]);
      if (sql.includes("AND st.target_id = $3")) rows = rows.filter((m) => m.target_id === params[2]);
      return ok(rows.map((m) => {
        const t = this.targets.find((x) => x.id === m.target_id)!;
        return { ...m, target_title: t.title, position: t.position, target_status: t.status };
      }));
    }
    if (sql.includes("FROM recruit_scouting_reports r")) {
      this.reportQueries.push({ text: sql, params });
      const ids = params[1] as string[];
      let rows = this.reports.filter((r) => r.club_id === params[0] && r.status === "submitted" && ids.includes(r.target_id as string));
      if (sql.includes("r.author_id = $3")) rows = rows.filter((r) => r.author_id === params[2]);
      return ok(rows);
    }
    throw new Error(`MembershipDb: unhandled query: ${sql}`);
  }
}

function seedReports(db: MembershipDb) {
  const base = { club_id: CLUB, status: "submitted", submitted_at: "2026-02-10T00:00:00.000Z", confidence: "high", assignment_id: null };
  db.reports.push(
    { ...base, id: "r-1", target_id: "t-1", author_id: "u-a", author_name: "Scout A", recommendation: "recommend", passing: 9, first_touch: 8 },
    { ...base, id: "r-2", target_id: "t-1", author_id: "u-b", author_name: "Scout B", recommendation: "do_not_recommend", passing: 5, first_touch: 8 },
    { ...base, id: "r-3", target_id: "t-2", author_id: "u-a", author_name: "Scout A", recommendation: "monitor", passing: 7 },
    { ...base, id: "r-4", target_id: "t-2", author_id: "u-a", status: "draft", recommendation: "recommend", passing: 10 },
  );
}

async function expectCode(promise: Promise<unknown>, code: string) {
  await assert.rejects(promise, (e: unknown) => e instanceof HttpError && e.code === code);
}

describe("ShortlistsService membership", () => {
  it("adds a player and emits an event; adding again is a no-op", async () => {
    const db = new MembershipDb();
    const svc = new ShortlistsService(db);
    const first = await svc.addTarget(CLUB, "user-1", "sl-1", { targetId: "t-1", note: "Saw him twice" });
    assert.equal(first.created, true);
    assert.equal(first.record.name, "Player One");
    assert.equal(first.record.note, "Saw him twice");
    const second = await svc.addTarget(CLUB, "user-1", "sl-1", { targetId: "t-1" });
    assert.equal(second.created, false);
    assert.equal(db.members.length, 1);
    assert.equal(db.outbox.length, 1);
  });

  it("rejects a player from another club", async () => {
    const svc = new ShortlistsService(new MembershipDb());
    await expectCode(svc.addTarget(CLUB, "u", "sl-1", { targetId: "t-x" }), RECRUIT_ERROR_CODES.TARGETS_NOT_FOUND);
  });

  it("rejects an unknown shortlist and a closed one", async () => {
    const db = new MembershipDb();
    const svc = new ShortlistsService(db);
    await expectCode(svc.addTarget(CLUB, "u", "nope", { targetId: "t-1" }), RECRUIT_ERROR_CODES.SHORTLISTS_NOT_FOUND);
    db.shortlists[0]!.status = "closed";
    await expectCode(svc.addTarget(CLUB, "u", "sl-1", { targetId: "t-1" }), RECRUIT_ERROR_CODES.SHORTLISTS_CLOSED);
    await expectCode(svc.removeTarget(CLUB, "u", "sl-1", "t-1"), RECRUIT_ERROR_CODES.SHORTLISTS_CLOSED);
  });

  it("removes a member and 404s when the player is not on the list", async () => {
    const db = new MembershipDb();
    const svc = new ShortlistsService(db);
    await svc.addTarget(CLUB, "u", "sl-1", { targetId: "t-1" });
    await svc.removeTarget(CLUB, "u", "sl-1", "t-1");
    assert.equal(db.members.length, 0);
    await expectCode(svc.removeTarget(CLUB, "u", "sl-1", "t-1"), RECRUIT_ERROR_CODES.SHORTLISTS_TARGET_NOT_FOUND);
  });

  it("lists members with player details", async () => {
    const db = new MembershipDb();
    const svc = new ShortlistsService(db);
    await svc.addTarget(CLUB, "u", "sl-1", { targetId: "t-1" });
    await svc.addTarget(CLUB, "u", "sl-1", { targetId: "t-2" });
    const result = await svc.listTargets(CLUB, "sl-1");
    assert.equal(result.meta.total, 2);
    assert.deepEqual(result.data.map((m) => m.position), ["RW", "LW"]);
  });
});

describe("ShortlistsService compare", () => {
  async function setup() {
    const db = new MembershipDb();
    seedReports(db);
    const svc = new ShortlistsService(db);
    for (const id of ["t-1", "t-2", "t-3"]) await svc.addTarget(CLUB, "u", "sl-1", { targetId: id });
    return { db, svc };
  }
  const reviewer = { userId: "u-head", permissions: [Permission.ScoutingReportsManage] };

  it("compares submitted reports only, from every scout, for reviewers", async () => {
    const { svc } = await setup();
    const { data } = await svc.compare(CLUB, "sl-1", ["t-1", "t-2"], reviewer);
    assert.equal(data.allScoutsIncluded, true);
    const one = data.players.find((p) => p.targetId === "t-1")!;
    const two = data.players.find((p) => p.targetId === "t-2")!;
    assert.equal(one.reportCount, 2);
    assert.equal(one.ratings.passing.average, 7);
    assert.equal(one.conflict, true);
    assert.deepEqual(one.reports.map((r) => r.authorName).sort(), ["Scout A", "Scout B"]);
    // The draft (r-4, passing 10) must not leak into the comparison.
    assert.equal(two.reportCount, 1);
    assert.equal(two.ratings.passing.average, 7);
    assert.deepEqual(data.leaders.firstTouch, ["t-1"]);
  });

  it("limits a scout to their own submitted reports", async () => {
    const { svc, db } = await setup();
    const scout = { userId: "u-b", permissions: [Permission.ScoutingReportsSubmit, Permission.ScoutingReportsRead] };
    const { data } = await svc.compare(CLUB, "sl-1", ["t-1", "t-2"], scout);
    assert.equal(data.allScoutsIncluded, false);
    const one = data.players.find((p) => p.targetId === "t-1")!;
    assert.equal(one.reportCount, 1);
    assert.equal(one.reports[0]!.authorId, "u-b");
    assert.equal(data.players.find((p) => p.targetId === "t-2")!.reportCount, 0);
    assert.ok(db.reportQueries.at(-1)!.text.includes("r.author_id = $3"));
  });

  it("returns nothing for a restricted caller without a user id", async () => {
    const { svc } = await setup();
    const { data } = await svc.compare(CLUB, "sl-1", ["t-1", "t-2"], { permissions: [] });
    assert.equal(data.players.every((p) => p.reportCount === 0), true);
  });

  it("defaults to all members and validates the selection", async () => {
    const { svc } = await setup();
    const all = await svc.compare(CLUB, "sl-1", undefined, reviewer);
    assert.equal(all.data.players.length, 3);
    await assert.rejects(svc.compare(CLUB, "sl-1", ["t-1"], reviewer), HttpError);
    await assert.rejects(svc.compare(CLUB, "sl-1", ["t-1", "t-x"], reviewer), HttpError);
  });
});
