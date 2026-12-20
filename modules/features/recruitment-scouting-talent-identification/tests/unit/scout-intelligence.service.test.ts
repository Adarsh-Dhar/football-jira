import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type {
  QueryResult,
  SqlClient,
} from "../../../academy-youth-development/database/database.types.ts";
import { ScoutIntelligenceService } from "../../services/scout-intelligence.service.ts";
import { Permission } from "../../policies/permissions.ts";

type Row = Record<string, unknown>;
const CLUB = "club-1";
const OTHER_CLUB = "club-2";

/**
 * Scripted SqlClient covering exactly the statements
 * ScoutIntelligenceService emits: target/assignment/report lists,
 * the submitted-reports join, scout-account lookup, the author-name
 * enrichment and the pipeline GROUP BYs.
 */
class IntellDb implements SqlClient {
  targets: Row[] = [
    {
      id: "t-1", club_id: CLUB, title: "Player One", position: "CM",
      current_club: "North FC", current_league: "League One",
      nationality: "English", status: "shortlisted",
      provider_ref: "PROVIDER-SECRET", squad_player_id: "sp-1",
    },
    {
      id: "t-2", club_id: CLUB, title: "Player Two", position: "ST",
      current_club: "South FC", status: "monitoring",
    },
    {
      id: "t-x", club_id: OTHER_CLUB, title: "Other Club Player",
      position: "CM", status: "discovered",
    },
  ];
  reports: Row[] = [
    {
      id: "r-1", club_id: CLUB, target_id: "t-1", author_id: "u-a",
      assignment_id: "a-1", title: "Match report", status: "submitted",
      recommendation: "recommend", confidence: "high",
      strengths: "Vision", weaknesses: "Pace", summary: "Strong",
      match_evidence: "Two assists", submitted_at: "2026-02-10T00:00:00Z",
      first_touch: 8, passing: 9, dribbling: 7, finishing: 6,
      tactical_understanding: 8, physical: 6, mental: 8,
      positional_suitability: 8, potential: 8,
    },
    {
      id: "r-2", club_id: CLUB, target_id: "t-1", author_id: "u-b",
      assignment_id: "a-2", title: "Second look", status: "submitted",
      recommendation: "do_not_recommend", confidence: "medium",
      strengths: "Technique", weaknesses: "End product", summary: "Watch",
      submitted_at: "2026-02-11T00:00:00Z",
      passing: 7, potential: 7,
    },
    {
      // Drafts must never surface through the intelligence reads.
      id: "r-3", club_id: CLUB, target_id: "t-1", author_id: "u-a",
      assignment_id: null, title: "WIP", status: "draft",
      recommendation: "recommend", summary: "unfinished",
    },
    {
      id: "r-x", club_id: OTHER_CLUB, target_id: "t-x", author_id: "u-z",
      assignment_id: null, title: "Foreign", status: "submitted",
      recommendation: "recommend",
    },
  ];
  assignments: Row[] = [
    {
      id: "a-1", club_id: CLUB, title: "Scout Player One", scout_id: "st-1",
      target_id: "t-1", fixture_id: "f-1", due_on: "2026-02-15",
      status: "completed", completed_at: "2026-02-12T00:00:00Z",
      jira_issue_key: "SCOUT-1", jira_status: "Done",
    },
    {
      id: "a-2", club_id: CLUB, title: "Second look", scout_id: "st-2",
      target_id: "t-1", fixture_id: null, due_on: "2026-03-01",
      status: "assigned",
    },
  ];
  scoutAccounts: Row[] = [
    { id: "sa-1", club_id: CLUB, staff_id: "st-1", user_id: "u-a" },
    { id: "sa-2", club_id: CLUB, staff_id: "st-2", user_id: "u-b" },
  ];
  staff: Row[] = [
    { id: "st-1", club_id: CLUB, full_name: "Scout A" },
    { id: "st-2", club_id: CLUB, full_name: "Scout B" },
  ];
  shortlists: Row[] = [
    {
      id: "sl-1", club_id: CLUB, title: "Summer shortlist",
      position: "CM", requirements: "Creative midfielders",
      status: "open", created_at: "2026-01-01", updated_at: "2026-01-01",
    },
    {
      id: "sl-2", club_id: CLUB, title: "Winter shortlist",
      position: "ST", requirements: "", status: "closed",
      created_at: "2026-02-01", updated_at: "2026-02-01",
    },
    {
      id: "sl-x", club_id: OTHER_CLUB, title: "Other shortlist",
      status: "open", created_at: "2026-01-01", updated_at: "2026-01-01",
    },
  ];
  squadPlans: Row[] = [
    {
      id: "sp-1", club_id: CLUB, title: "First-team plan",
      position: "CB", notes: "Cover centre-back depth",
      season_id: "season-1", status: "approved",
      created_at: "2026-01-01", updated_at: "2026-01-01",
    },
    {
      id: "sp-2", club_id: CLUB, title: "Youth plan",
      position: "CM", notes: null, season_id: null,
      status: "draft", created_at: "2026-01-02", updated_at: "2026-01-02",
    },
    {
      id: "sp-x", club_id: OTHER_CLUB, title: "Other plan",
      position: "ST", status: "approved",
      created_at: "2026-01-01", updated_at: "2026-01-01",
    },
  ];
  squadPlayers: Row[] = [
    { id: "p-1", club_id: CLUB, position: "CB", status: "active" },
    { id: "p-2", club_id: CLUB, position: "centre back", status: "active" },
    { id: "p-3", club_id: CLUB, position: "CM", status: "active" },
    { id: "p-4", club_id: CLUB, position: "CM", status: "on_loan" },
    { id: "p-x", club_id: OTHER_CLUB, position: "CB", status: "active" },
  ];
  shortlistTargets: Row[] = [
    {
      id: "m-1", club_id: CLUB, shortlist_id: "sl-1", target_id: "t-1",
      added_by: null, note: "Watch closely", created_at: "2026-01-02",
      target_title: "Player One", player_name: null, position: "CM",
      current_club: "North FC", current_league: "League One",
      nationality: "English", date_of_birth: null, preferred_foot: null,
      height_cm: null, target_status: "shortlisted",
    },
    {
      id: "m-2", club_id: CLUB, shortlist_id: "sl-1", target_id: "t-2",
      added_by: null, note: null, created_at: "2026-01-03",
      target_title: "Player Two", player_name: null, position: "ST",
      current_club: "South FC", current_league: null, nationality: null,
      date_of_birth: null, preferred_foot: null, height_cm: null,
      target_status: "monitoring",
    },
    {
      id: "m-x", club_id: OTHER_CLUB, shortlist_id: "sl-x", target_id: "t-x",
      added_by: null, note: null, created_at: "2026-01-02",
      target_title: "Other Club Player", player_name: null, position: "CM",
      current_club: null, current_league: null, nationality: null,
      date_of_birth: null, preferred_foot: null, height_cm: null,
      target_status: "discovered",
    },
  ];

  private authorName(report: Row): string | null {
    const account = this.scoutAccounts.find(
      (a) => a.club_id === report.club_id && a.user_id === report.author_id,
    );
    const staff = this.staff.find(
      (s) => s.club_id === account?.club_id && s.id === account?.staff_id,
    );
    return (staff?.full_name as string) ?? null;
  }

  private paginate(rows: Row[], sql: string, params: unknown[]) {
    const m = sql.match(/LIMIT \$(\d+) OFFSET \$(\d+)$/);
    if (!m) return rows;
    const limit = Number(params[Number(m[1]) - 1]);
    const offset = Number(params[Number(m[2]) - 1]);
    return rows.slice(offset, offset + limit);
  }

  async query<T = Row>(
    text: string,
    params: unknown[] = [],
  ): Promise<QueryResult<T>> {
    const sql = text.replace(/\s+/g, " ").trim();
    const ok = (rows: Row[]) => ({ rows: rows as T[], rowCount: rows.length });
    if (/^(BEGIN|COMMIT|ROLLBACK)/.test(sql)) return ok([]);

    // ---- positional analysis: approved squad-plan requirements -----
    if (sql.includes("FROM season_squad_plans")) {
      return ok(
        this.squadPlans
          .filter(
            (p) =>
              p.club_id === params[0] &&
              (!sql.includes("status = 'approved'") || p.status === "approved"),
          )
          .sort((a, b) =>
            String(b.created_at).localeCompare(String(a.created_at)),
          )
          .slice(0, 200),
      );
    }

    // ---- positional analysis: squad depth by free-text position ----
    if (sql.includes("FROM squad_players") && sql.includes("GROUP BY position")) {
      const counts = new Map<string, number>();
      for (const player of this.squadPlayers) {
        if (player.club_id !== params[0] || player.status !== "active") {
          continue;
        }
        const key = String(player.position ?? "");
        counts.set(key, (counts.get(key) ?? 0) + 1);
      }
      return ok(
        [...counts].map(([position, count]) => ({
          position: position || null,
          count: String(count),
        })),
      );
    }

    // ---- positional analysis: target pipeline counts by position ---
    if (
      sql.includes("FROM recruit_targets") &&
      sql.includes("GROUP BY position, status")
    ) {
      const active = new Set(["discovered", "monitoring", "shortlisted"]);
      const counts = new Map<string, number>();
      for (const target of this.targets) {
        if (
          target.club_id !== params[0] ||
          !active.has(String(target.status))
        ) {
          continue;
        }
        const key = `${String(target.position ?? "")}::${String(target.status)}`;
        counts.set(key, (counts.get(key) ?? 0) + 1);
      }
      return ok(
        [...counts].map(([key, count]) => {
          const [position, status] = key.split("::");
          return {
            position: position || null,
            status,
            count: String(count),
          };
        }),
      );
    }

    // ---- positional analysis: candidate target ids ------------------
    if (
      sql.includes("FROM recruit_targets") &&
      sql.includes("SELECT id, position, status, created_at")
    ) {
      const active = new Set(["discovered", "monitoring", "shortlisted"]);
      return ok(
        this.targets
          .filter(
            (t) =>
              t.club_id === params[0] && active.has(String(t.status)),
          )
          .sort((a, b) =>
            String(b.created_at ?? "").localeCompare(String(a.created_at ?? "")),
          )
          .slice(0, 500)
          .map((t) => ({
            id: t.id,
            position: t.position ?? null,
            status: t.status,
            created_at: t.created_at ?? null,
          })),
      );
    }

    // ---- pipeline summary GROUP BYs --------------------------------
    if (sql.startsWith("SELECT status, COUNT(*)::text AS count")) {
      const table = sql.includes("recruit_targets")
        ? this.targets
        : sql.includes("recruit_scouting_assignments")
          ? this.assignments
          : null;
      if (!table) throw new Error(`IntellDb: bad GROUP BY: ${sql}`);
      const counts = new Map<string, number>();
      for (const r of table) {
        if (r.club_id !== params[0]) continue;
        counts.set(String(r.status), (counts.get(String(r.status)) ?? 0) + 1);
      }
      return ok([...counts].map(([status, count]) => ({ status, count: String(count) })));
    }
    if (
      sql.startsWith("SELECT COUNT(*)::text AS count FROM recruit_scouting_reports")
    ) {
      const n = this.reports.filter(
        (r) => r.club_id === params[0] && r.status === "submitted",
      ).length;
      return ok([{ count: String(n) }]);
    }

    // ---- author-name enrichment for the un-paged report list -------
    if (sql.includes("SELECT r.id, s.full_name AS author_name")) {
      const ids = params[1] as string[];
      return ok(
        this.reports
          .filter((r) => r.club_id === params[0] && ids.includes(r.id as string))
          .map((r) => ({ id: r.id, author_name: this.authorName(r) })),
      );
    }

    // ---- report attribute-rating snapshots (v27) --------------------
    if (sql.includes("FROM recruit_scout_report_attribute_ratings")) {
      return ok([]);
    }

    // ---- submittedReports join (comparison + profile + reports) ----
    if (sql.includes("r.target_id = ANY(")) {
      const ids = params[1] as string[];
      let rows = this.reports.filter(
        (r) =>
          r.club_id === params[0] &&
          r.status === "submitted" &&
          ids.includes(r.target_id as string),
      );
      if (sql.includes("r.author_id = $3")) {
        rows = rows.filter((r) => r.author_id === params[2]);
      }
      return ok(
        rows
          .sort((a, b) =>
            String(b.submitted_at).localeCompare(String(a.submitted_at)),
          )
          .map((r) => ({ ...r, author_name: this.authorName(r) })),
      );
    }

    // ---- scout account lookup by user --------------------------------
    if (sql.includes("FROM recruit_scout_accounts a") && sql.includes("a.user_id")) {
      return ok(
        this.scoutAccounts.filter(
          (a) => a.club_id === params[0] && a.user_id === params[1],
        ),
      );
    }

    // ---- scouting assignments list -----------------------------------
    if (sql.includes("FROM recruit_scouting_assignments r")) {
      if (sql.startsWith("SELECT COUNT")) {
        const n = this.assignments.filter((a) => {
          if (a.club_id !== params[0]) return false;
          if (sql.includes("r.status = $2") && a.status !== params[1]) return false;
          if (sql.includes("r.scout_id = $2") && a.scout_id !== params[1]) return false;
          if (sql.includes("r.target_id = $2") && a.target_id !== params[1]) return false;
          return true;
        }).length;
        return ok([{ count: String(n) }]);
      }
      let rows = this.assignments.filter((a) => {
        if (a.club_id !== params[0]) return false;
        if (sql.includes("r.status = $2") && a.status !== params[1]) return false;
        if (sql.includes("r.scout_id = $2") && a.scout_id !== params[1]) return false;
        if (sql.includes("r.target_id = $2") && a.target_id !== params[1]) return false;
        return true;
      });
      rows = this.paginate(rows, sql, params);
      return ok(
        rows.map((a) => ({
          ...a,
          scout_name:
            this.staff.find((s) => s.id === a.scout_id)?.full_name ?? null,
          target_name:
            this.targets.find((t) => t.id === a.target_id)?.title ?? null,
        })),
      );
    }

    // ---- scouting reports list (repo.list) ---------------------------
    if (sql.includes("FROM recruit_scouting_reports r") && sql.includes("target_name")) {
      if (sql.startsWith("SELECT COUNT")) {
        const n = this.reports.filter((r) => {
          if (r.club_id !== params[0] || r.status !== "submitted") return false;
          if (sql.includes("r.author_id = $2") && r.author_id !== params[1]) return false;
          return true;
        }).length;
        return ok([{ count: String(n) }]);
      }
      let rows = this.reports.filter((r) => {
        if (r.club_id !== params[0] || r.status !== "submitted") return false;
        const authorIdx = sql.indexOf("r.author_id = $");
        if (authorIdx !== -1) {
          const n = Number(sql.slice(authorIdx + "r.author_id = $".length).match(/\d+/)?.[0]);
          if (r.author_id !== params[n - 1]) return false;
        }
        return true;
      });
      rows = rows
        .sort((a, b) => String(b.created_at ?? "").localeCompare(String(a.created_at ?? "")))
        .slice();
      rows = this.paginate(rows, sql, params);
      return ok(rows.map((r) => ({ ...r, author_name: this.authorName(r) })));
    }

    // ---- shortlist membership counts --------------------------------
    if (
      sql.includes("FROM recruit_shortlist_targets") &&
      sql.includes("GROUP BY shortlist_id")
    ) {
      const ids = params[1] as string[];
      const counts = new Map<string, number>();
      for (const member of this.shortlistTargets) {
        if (
          member.club_id === params[0] &&
          ids.includes(member.shortlist_id as string)
        ) {
          const key = String(member.shortlist_id);
          counts.set(key, (counts.get(key) ?? 0) + 1);
        }
      }
      return ok(
        [...counts].map(([shortlist_id, count]) => ({
          shortlist_id,
          count: String(count),
        })),
      );
    }

    // ---- shortlist members (joined target display fields) -----------
    if (sql.includes("FROM recruit_shortlist_targets st")) {
      let rows = this.shortlistTargets.filter(
        (m) => m.club_id === params[0] && m.shortlist_id === params[1],
      );
      if (sql.includes("t.position ILIKE $3")) {
        const position = String(params[2] ?? "").toLowerCase();
        rows = rows.filter(
          (m) => String(m.position ?? "").toLowerCase() === position,
        );
      }
      return ok(rows);
    }

    // ---- shortlists findById ----------------------------------------
    if (sql.startsWith("SELECT * FROM recruit_shortlists")) {
      return ok(
        this.shortlists.filter(
          (s) => s.club_id === params[0] && s.id === params[1],
        ),
      );
    }

    // ---- shortlists list --------------------------------------------
    if (sql.includes("FROM recruit_shortlists r")) {
      let rows = this.shortlists.filter((s) => s.club_id === params[0]);
      let p = 1;
      if (sql.includes("r.status = $")) {
        const status = params[p];
        p += 1;
        rows = rows.filter((s) => s.status === status);
      }
      if (sql.includes("AND r.position ILIKE $")) {
        const position = String(params[p] ?? "").toLowerCase();
        p += 1;
        rows = rows.filter(
          (s) => String(s.position ?? "").toLowerCase() === position,
        );
      }
      if (sql.includes("r.title ILIKE $")) {
        const pattern = String(params[p] ?? "");
        p += 1;
        const needle = pattern.replace(/^%/, "").replace(/%$/, "").toLowerCase();
        rows = rows.filter((s) =>
          [s.title, s.position, s.requirements].some((value) =>
            String(value ?? "").toLowerCase().includes(needle),
          ),
        );
      }
      if (sql.startsWith("SELECT COUNT")) {
        return ok([{ count: String(rows.length) }]);
      }
      rows = this.paginate(rows, sql, params);
      return ok(rows);
    }

    // ---- targets findById / list -------------------------------------
    if (sql.includes("FROM recruit_targets r")) {
      if (sql.startsWith("SELECT COUNT")) {
        const n = this.targets.filter((t) => t.club_id === params[0]).length;
        return ok([{ count: String(n) }]);
      }
      let rows = this.targets.filter((t) => t.club_id === params[0]);
      const idMatch = sql.match(/r\.id = \$(\d+)/);
      if (idMatch) {
        rows = rows.filter((t) => t.id === params[Number(idMatch[1]) - 1]);
      }
      rows = this.paginate(rows, sql, params);
      return ok(rows.map((t) => ({ ...t, player_name: null })));
    }

    throw new Error(`IntellDb: unhandled query: ${sql}`);
  }
}

const reviewer = {
  userId: "u-head",
  permissions: [
    Permission.ScoutingReportsManage,
    Permission.ScoutingAssignmentsManage,
  ],
};
const scoutA = {
  userId: "u-a",
  permissions: [
    Permission.ScoutingReportsRead,
    Permission.ScoutingReportsSubmit,
  ],
};

const FORBIDDEN = /medical|due_?diligence|approval|contract|salary|fee|bank|provider_ref|squad_player_id/i;

function assertAllowListed(value: unknown, path = "root") {
  if (Array.isArray(value)) {
    value.forEach((v, i) => assertAllowListed(v, `${path}[${i}]`));
    return;
  }
  if (value && typeof value === "object") {
    for (const [key, v] of Object.entries(value)) {
      assert.ok(!FORBIDDEN.test(key), `${path}.${key} is not allow-listed`);
      assertAllowListed(v, `${path}.${key}`);
    }
  }
}

describe("ScoutIntelligenceService", () => {
  it("lists targets with allow-listed fields only", async () => {
    const svc = new ScoutIntelligenceService(new IntellDb());
    const { data, meta } = await svc.listTargets(CLUB, { search: "player" });
    assert.equal(meta.total, 2);
    assert.equal(data.length, 2);
    for (const t of data) {
      assertAllowListed(t);
      assert.ok("providerRef" in t === false);
      assert.ok("squadPlayerId" in t === false);
    }
    assert.equal(JSON.stringify(data).includes("PROVIDER-SECRET"), false);
  });

  it("returns a player profile with submitted reports and assignments, never drafts", async () => {
    const svc = new ScoutIntelligenceService(new IntellDb());
    const profile = await svc.getPlayerProfile(CLUB, "t-1", reviewer);
    assert.equal(profile.player.name, "Player One");
    assert.equal(profile.reports.length, 2);
    assert.deepEqual(
      profile.reports.map((r) => r.scoutName).sort(),
      ["Scout A", "Scout B"],
    );
    const scoutAReport = profile.reports.find((r) => r.scoutName === "Scout A")!;
    assert.equal(scoutAReport.ratings?.passing, 9);
    assert.equal(profile.assignments.length, 2);
    assert.equal(profile.assignments[0]!.jiraIssueKey, "SCOUT-1");
    assertAllowListed(profile);
    const json = JSON.stringify(profile);
    assert.equal(json.includes("WIP"), false);
    assert.equal(FORBIDDEN.test(json), false);
  });

  it("scopes a non-reviewer caller to their own reports and assignments", async () => {
    const svc = new ScoutIntelligenceService(new IntellDb());
    const profile = await svc.getPlayerProfile(CLUB, "t-1", scoutA);
    assert.equal(profile.reports.length, 1);
    assert.equal(profile.reports[0]!.scoutName, "Scout A");
    // Scout A must not see Scout B's assignment metadata through the
    // player profile - only work booked to their own staff record.
    assert.equal(profile.assignments.length, 1);
    assert.equal(profile.assignments[0]!.scoutName, "Scout A");
    assert.equal(
      profile.assignments.some((a) => a.scoutName === "Scout B"),
      false,
    );

    const reports = await svc.getScoutingReports(CLUB, "t-1", scoutA);
    assert.equal(reports.data.length, 1);

    // Assignments scope to the caller's linked staff record.
    const assignments = await svc.listAssignments(CLUB, {}, scoutA);
    assert.equal(assignments.data.length, 1);
    assert.equal(assignments.data[0]!.scoutName, "Scout A");
    assertAllowListed(assignments);
  });

  it("hides player-profile assignments from a scout with no linked staff record", async () => {
    const svc = new ScoutIntelligenceService(new IntellDb());
    const unlinked = {
      userId: "u-nobody",
      permissions: [
        Permission.ScoutingReportsRead,
        Permission.ScoutingReportsSubmit,
      ],
    };
    const profile = await svc.getPlayerProfile(CLUB, "t-1", unlinked);
    assert.equal(profile.reports.length, 0);
    assert.equal(profile.assignments.length, 0);
  });

  it("compares players from submitted reports and flags disagreement", async () => {
    const svc = new ScoutIntelligenceService(new IntellDb());
    const result = await svc.comparePlayers(CLUB, ["t-1", "t-2"], reviewer);
    const one = result.players.find((p) => p.targetId === "t-1")!;
    const two = result.players.find((p) => p.targetId === "t-2")!;
    assert.equal(one.reportCount, 2);
    assert.equal(one.conflict, true);
    assert.ok(one.conflictReasons.length > 0);
    assert.equal(two.reportCount, 0);
    assert.equal(one.reports.length, 2);
    assert.equal("authorId" in one.reports[0]!, false);
    assertAllowListed(result);
    assert.equal(FORBIDDEN.test(JSON.stringify(result)), false);

    await assert.rejects(
      svc.comparePlayers(CLUB, ["t-1"], reviewer),
      /between 2 and 6/,
    );
    await assert.rejects(
      svc.comparePlayers(CLUB, ["t-1", "t-x"], reviewer),
      /not found|Not found/i,
    );
  });

  it("returns shortlist membership by id and resolves a unique search", async () => {
    const svc = new ScoutIntelligenceService(new IntellDb());

    const byId = await svc.getScoutShortlist(CLUB, { shortlistId: "sl-1" });
    assert.equal(byId.data.shortlist?.title, "Summer shortlist");
    assert.equal(byId.data.members.length, 2);
    assert.deepEqual(
      byId.data.members.map((m) => m.targetId).sort(),
      ["t-1", "t-2"],
    );
    assert.equal(byId.data.members[0]?.note, "Watch closely");
    assertAllowListed(byId);
    assert.equal(FORBIDDEN.test(JSON.stringify(byId)), false);

    const bySearch = await svc.getScoutShortlist(CLUB, { search: "summer" });
    assert.equal(bySearch.data.shortlist?.id, "sl-1");
    assert.equal(bySearch.data.members.length, 2);
    assertAllowListed(bySearch);
  });

  it("returns shortlist candidates without members when search is ambiguous", async () => {
    const svc = new ScoutIntelligenceService(new IntellDb());
    const result = await svc.getScoutShortlist(CLUB, { search: "shortlist" });
    assert.equal(result.data.shortlist, null);
    assert.equal(result.data.members.length, 0);
    assert.deepEqual(
      result.data.matches.map((m) => m.title).sort(),
      ["Summer shortlist", "Winter shortlist"],
    );
    assert.deepEqual(
      result.data.matches.map((m) => m.memberCount).sort(),
      [0, 2],
    );
    assertAllowListed(result);
  });

  it("rejects an unknown shortlist status", async () => {
    const svc = new ScoutIntelligenceService(new IntellDb());
    await assert.rejects(
      svc.getScoutShortlist(CLUB, { status: "archived" }),
      /Unknown shortlists status/,
    );
  });

  it("analyses positional coverage from squad plans, squad depth and pipeline", async () => {
    const svc = new ScoutIntelligenceService(new IntellDb());
    const result = await svc.getPositionalAnalysis(CLUB, {});

    assert.equal(result.requirements.length, 1);
    assert.equal(result.requirements[0]?.position, "CB");
    assert.equal(result.requirements[0]?.group, "DEF");
    assertAllowListed(result);
    assert.equal(FORBIDDEN.test(JSON.stringify(result)), false);

    const def = result.coverage.find((row) => row.group === "DEF")!;
    assert.equal(def.requirements, 1);
    assert.equal(def.squadDepth, 2);
    assert.equal(def.activeTargets, 0);
    assert.equal(def.status, "gap");

    const mid = result.coverage.find((row) => row.group === "MID")!;
    assert.equal(mid.shortlistedTargets, 1);
    assert.equal(mid.openShortlists, 1);
    assert.equal(mid.shortlistMemberCount, 2);
    assert.deepEqual(mid.candidateTargetIds, ["t-1"]);

    const fwd = result.coverage.find((row) => row.group === "FWD")!;
    assert.equal(fwd.activeTargets, 1);
    assert.deepEqual(fwd.candidateTargetIds, ["t-2"]);

    assert.deepEqual(result.summary, {
      approvedRequirements: 1,
      positionRequirements: 1,
      generalRequirements: 0,
      activeSquadPlayers: 3,
      activeTargets: 2,
      shortlistedTargets: 1,
      openShortlists: 1,
      shortlistMembers: 2,
    });
  });

  it("focuses positional analysis on one position", async () => {
    const svc = new ScoutIntelligenceService(new IntellDb());
    const result = await svc.getPositionalAnalysis(CLUB, { position: "CB" });

    assert.equal(result.coverage.length, 1);
    assert.equal(result.coverage[0]?.group, "DEF");
    assert.equal(result.focus?.position, "cb");
    assert.equal(result.focus?.group, "DEF");
    assert.equal(result.focus?.squadDepth, 1);
  });

  it("summarises the pipeline per stage", async () => {
    const svc = new ScoutIntelligenceService(new IntellDb());
    const summary = await svc.getPipelineSummary(CLUB);
    assert.deepEqual(summary.targetsByStage, {
      shortlisted: 1,
      monitoring: 1,
    });
    assert.deepEqual(summary.assignmentsByStatus, {
      completed: 1,
      assigned: 1,
    });
    assert.equal(summary.submittedReports, 2);
    assertAllowListed(summary);
  });
});
