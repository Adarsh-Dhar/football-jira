import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type {
  QueryResult,
  SqlClient,
} from "../../../academy-youth-development/database/database.types.ts";
import { ScoutingJiraService } from "../../services/scouting-jira.service.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "11111111-1111-4111-8111-111111111111";
const ASSIGNMENT_ID = "22222222-2222-4222-8222-222222222222";

/**
 * Minimal SqlClient stub: routes each statement to a handler by SQL
 * substring. Records every statement so tests can assert on the
 * UPDATE that applyIssueState emits.
 */
class StubDb implements SqlClient {
  readonly statements: { text: string; params: unknown[] }[] = [];
  handler: (sql: string, params: unknown[]) => Record<string, unknown>[] =
    () => [];

  async query<TRow = Record<string, unknown>>(
    text: string,
    params: unknown[] = [],
  ): Promise<QueryResult<TRow>> {
    this.statements.push({ text, params });
    const rows = this.handler(text.replace(/\s+/g, " "), params);
    return { rows: rows as TRow[], rowCount: rows.length };
  }

  updates(): { text: string; params: unknown[] }[] {
    return this.statements.filter((s) => s.text.startsWith("UPDATE "));
  }
}

const ASSIGNMENT_ROW = {
  id: ASSIGNMENT_ID,
  club_id: CLUB,
  title: "Evaluate Player A",
  status: "in_progress",
  scout_id: "staff-1",
  target_id: "target-1",
  fixture_id: "fixture-1",
  due_on: "2026-12-20",
  observation_note: null,
  jira_issue_id: null,
  jira_issue_key: "SCOUT-7",
  jira_status: null,
  jira_status_category: null,
  jira_needs_review: false,
  jira_event_at: null,
  jira_synced_at: null,
};

function contextRow(overrides: Record<string, unknown> = {}) {
  return {
    ...ASSIGNMENT_ROW,
    target_name: "Player A",
    target_position: "CAM",
    target_current_club: "Northside FC",
    target_current_league: "League One",
    target_status: "monitoring",
    target_profile_url: null,
    scout_name: "Scout One",
    fixture_opponent: "Rovers",
    fixture_kickoff_at: "2026-12-21T19:00:00.000Z",
    ...overrides,
  };
}

describe("ScoutingJiraService.applyIssueState", () => {
  it("returns false when no assignment carries the issue key", async () => {
    const db = new StubDb();
    db.handler = () => [];
    const svc = new ScoutingJiraService(db);
    const hit = await svc.applyIssueState(CLUB, {
      key: "SCOUT-1",
      statusCategory: "new",
    });
    assert.equal(hit, false);
    assert.equal(db.updates().length, 0);
  });

  it("mirrors Jira status but never completes the assignment", async () => {
    const db = new StubDb();
    db.handler = (sql) => {
      if (sql.includes("SELECT id, status, jira_event_at")) {
        return [{ id: ASSIGNMENT_ID, status: "in_progress", jira_event_at: null }];
      }
      return [];
    };
    const svc = new ScoutingJiraService(db);
    const hit = await svc.applyIssueState(CLUB, {
      key: "SCOUT-7",
      id: "10001",
      statusName: "Done",
      statusCategory: "done",
      assigneeAccountId: "acct-1",
      dueOn: "2026-12-22",
      eventAt: Date.now(),
    });
    assert.equal(hit, true);

    const update = db.updates()[0]!;
    // Jira Done flags the assignment for review; the operational
    // status column is never written by the Jira sync.
    assert.match(update.text, /jira_needs_review = \$\d+/);
    assert.doesNotMatch(update.text, /\bstatus = \$/);
    assert.ok(update.params.includes("done"));
    assert.ok(update.params.includes(true));
    assert.ok(update.params.includes("acct-1"));
  });

  it("does not flag review for ordinary in-progress Jira states", async () => {
    const db = new StubDb();
    db.handler = (sql) => {
      if (sql.includes("SELECT id, status, jira_event_at")) {
        return [{ id: ASSIGNMENT_ID, status: "assigned", jira_event_at: null }];
      }
      return [];
    };
    const svc = new ScoutingJiraService(db);
    await svc.applyIssueState(CLUB, {
      key: "SCOUT-7",
      statusName: "In Progress",
      statusCategory: "indeterminate",
      eventAt: Date.now(),
    });
    const update = db.updates()[0]!;
    assert.ok(update.params.includes(false));
  });

  it("flags review when a completed assignment's issue leaves Done", async () => {
    const db = new StubDb();
    db.handler = (sql) => {
      if (sql.includes("SELECT id, status, jira_event_at")) {
        return [{ id: ASSIGNMENT_ID, status: "completed", jira_event_at: null }];
      }
      return [];
    };
    const svc = new ScoutingJiraService(db);
    await svc.applyIssueState(CLUB, {
      key: "SCOUT-7",
      statusName: "In Progress",
      statusCategory: "indeterminate",
      eventAt: Date.now(),
    });
    assert.ok(db.updates()[0]!.params.includes(true));
  });

  it("drops stale out-of-order events", async () => {
    const db = new StubDb();
    db.handler = (sql) => {
      if (sql.includes("SELECT id, status, jira_event_at")) {
        return [
          {
            id: ASSIGNMENT_ID,
            status: "assigned",
            jira_event_at: new Date("2026-12-19T12:00:00Z"),
          },
        ];
      }
      return [];
    };
    const svc = new ScoutingJiraService(db);
    const hit = await svc.applyIssueState(CLUB, {
      key: "SCOUT-7",
      statusCategory: "done",
      eventAt: new Date("2026-12-19T11:00:00Z").getTime(),
    });
    assert.equal(hit, true);
    assert.equal(db.updates().length, 0);
  });

  it("flags review on issue deletion and keeps the stored link", async () => {
    const db = new StubDb();
    db.handler = (sql) => {
      if (sql.includes("SELECT id, status, jira_event_at")) {
        return [{ id: ASSIGNMENT_ID, status: "assigned", jira_event_at: null }];
      }
      return [];
    };
    const svc = new ScoutingJiraService(db);
    await svc.applyIssueState(CLUB, { key: "SCOUT-7", deleted: true });
    const update = db.updates()[0]!;
    assert.ok(update.params.includes(true));
    assert.doesNotMatch(update.text, /jira_issue_key/);
  });
});

describe("ScoutingJiraService.linkIssue", () => {
  function linkDb(existing: Record<string, unknown> | null) {
    const db = new StubDb();
    db.handler = (sql) => {
      if (sql.includes("SELECT r.*, s.full_name") || sql.includes("FROM recruit_scouting_assignments r")) {
        return existing ? [{ ...existing }] : [];
      }
      if (sql.includes("SELECT id FROM recruit_scouting_assignments")) {
        return [];
      }
      if (sql.startsWith("UPDATE recruit_scouting_assignments")) {
        return [{ ...(existing ?? {}), jira_issue_key: "SCOUT-9" }];
      }
      return [];
    };
    return db;
  }

  it("rejects malformed issue keys", async () => {
    const svc = new ScoutingJiraService(new StubDb());
    await assert.rejects(
      svc.linkIssue(CLUB, ASSIGNMENT_ID, "not a key"),
      (err: unknown) => err instanceof HttpError,
    );
  });

  it("stores the issue key and synced timestamp", async () => {
    const db = linkDb({ ...ASSIGNMENT_ROW, jira_issue_key: null });
    const svc = new ScoutingJiraService(db);
    const record = await svc.linkIssue(CLUB, ASSIGNMENT_ID, "SCOUT-9", "55");
    assert.equal(record.jiraIssueKey, "SCOUT-9");
    const update = db.updates()[0]!;
    assert.match(update.text, /jira_issue_key = \$\d+/);
    assert.match(update.text, /jira_synced_at = \$\d+/);
  });

  it("is idempotent when the same key is linked again", async () => {
    const db = linkDb({ ...ASSIGNMENT_ROW });
    const svc = new ScoutingJiraService(db);
    const record = await svc.linkIssue(CLUB, ASSIGNMENT_ID, "SCOUT-7");
    assert.equal(record.jiraIssueKey, "SCOUT-7");
    assert.equal(db.updates().length, 0);
  });

  it("rejects a key already linked to another assignment", async () => {
    const db = new StubDb();
    db.handler = (sql) => {
      if (sql.includes("FROM recruit_scouting_assignments r")) {
        return [{ ...ASSIGNMENT_ROW, jira_issue_key: null }];
      }
      if (sql.includes("SELECT id FROM recruit_scouting_assignments")) {
        return [{ id: "other-assignment" }];
      }
      return [];
    };
    const svc = new ScoutingJiraService(db);
    await assert.rejects(
      svc.linkIssue(CLUB, ASSIGNMENT_ID, "SCOUT-8"),
      /already linked/,
    );
  });
});

describe("ScoutingJiraService.contextForIssue", () => {
  it("returns null when no assignment carries the key", async () => {
    const db = new StubDb();
    db.handler = () => [];
    const svc = new ScoutingJiraService(db);
    assert.equal(await svc.contextForIssue(CLUB, "SCOUT-1"), null);
  });

  it("returns player, scout, fixture and report context", async () => {
    const db = new StubDb();
    db.handler = (sql) => {
      if (sql.includes("FROM recruit_scouting_assignments a")) {
        return [contextRow()];
      }
      if (sql.includes("FROM recruit_scouting_reports")) {
        return [
          {
            id: "report-1",
            title: "Player A evaluation",
            recommendation: "monitor",
            submitted_at: "2026-12-19T10:00:00.000Z",
          },
        ];
      }
      if (sql.includes("FROM recruit_scout_accounts")) {
        return [{ atlassian_account_id: "5b10a2844c20165700ede21g" }];
      }
      return [];
    };
    const svc = new ScoutingJiraService(db);
    const ctx = await svc.contextForIssue(CLUB, "SCOUT-7");
    assert.ok(ctx);
    assert.equal(ctx.assignmentId, ASSIGNMENT_ID);
    assert.equal(ctx.target?.name, "Player A");
    assert.equal(ctx.target?.position, "CAM");
    assert.equal(ctx.scout?.name, "Scout One");
    assert.equal(ctx.fixture?.opponent, "Rovers");
    assert.equal(ctx.assigneeAccountId, "5b10a2844c20165700ede21g");
    assert.equal(ctx.report?.id, "report-1");
    assert.equal(ctx.jiraIssueKey, "SCOUT-7");
  });
});
