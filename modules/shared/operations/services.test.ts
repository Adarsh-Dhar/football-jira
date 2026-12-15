import { describe, it } from "node:test";
import assert from "node:assert/strict";

import { SharedOpsError, SharedTaskService } from "./services.ts";

/**
 * Minimal in-memory SqlClient covering only the statements
 * SharedTaskService emits for member validation, assignment and
 * the overdue-escalation sweep.
 */
const CLUB = "club-1";
const MEMBER = "11111111-1111-4111-8111-111111111111";
const NON_MEMBER = "22222222-2222-4222-8222-222222222222";

class FakeOpsDb {
  members = new Set([MEMBER]);
  tasks: Record<string, unknown>[] = [];
  notifications: Record<string, unknown>[] = [];
  private seq = 0;

  async query(text: string, params: unknown[] = []) {
    const sql = text.replace(/\s+/g, " ").trim();

    if (sql.includes("FROM platform_forge_user_access")) {
      const isMember = this.members.has(String(params[1]));
      return { rows: isMember ? [{ "?column?": 1 }] : [] };
    }

    if (sql.startsWith("INSERT INTO shared_tasks")) {
      this.seq += 1;
      const row = {
        id: `task-${this.seq}`,
        club_id: params[0],
        title: params[1],
        description: params[2],
        priority: params[3],
        assignee_user_id: params[4],
        due_on: params[5],
        depends_on: params[6],
        source_module: params[7],
        source_ref: params[8],
        created_by_user_id: params[9],
        status: "open",
        completed_at: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      this.tasks.push(row);
      return { rows: [{ ...row }] };
    }

    if (sql.startsWith("SELECT * FROM shared_tasks") && sql.includes("overdue_escalated_at IS NULL")) {
      const today = new Date().toISOString().slice(0, 10);
      const rows = this.tasks.filter(
        (t) =>
          t.club_id === params[0] &&
          ["open", "in_progress", "blocked"].includes(String(t.status)) &&
          t.due_on != null &&
          String(t.due_on) < today &&
          t.overdue_escalated_at == null,
      );
      return { rows: rows.map((r) => ({ ...r })) };
    }

    if (sql.startsWith("UPDATE shared_tasks") && sql.includes("overdue_escalated_at = now()")) {
      const row = this.tasks.find(
        (t) => t.club_id === params[0] && t.id === params[1],
      );
      if (row) {
        if (["low", "normal"].includes(String(row.priority))) {
          row.priority = "high";
        }
        row.overdue_escalated_at = new Date().toISOString();
      }
      return { rows: [] };
    }

    if (sql.startsWith("INSERT INTO shared_notifications")) {
      this.notifications.push({
        club_id: params[0],
        recipient_user_id: params[1],
        type: "task.overdue",
        title: params[2],
        source_ref: params[5],
      });
      return { rows: [{ id: `notif-${this.notifications.length}` }] };
    }

    throw new Error(`FakeOpsDb: unhandled query: ${sql}`);
  }
}

describe("SharedTaskService member validation", () => {
  it("rejects assignment to a non-member on create", async () => {
    const db = new FakeOpsDb();
    const svc = new SharedTaskService(db as never);
    await assert.rejects(
      svc.create(CLUB, {
        title: "Kit check",
        assigneeUserId: NON_MEMBER,
      }),
      (err: unknown) =>
        err instanceof SharedOpsError &&
        /not an active member/.test(err.message),
    );
  });

  it("accepts assignment to an active club member", async () => {
    const db = new FakeOpsDb();
    const svc = new SharedTaskService(db as never);
    const task = await svc.create(CLUB, {
      title: "Kit check",
      assigneeUserId: MEMBER,
    });
    assert.equal(task.assigneeUserId, MEMBER);
  });

  it("rejects malformed assignee ids before hitting the database", async () => {
    const db = new FakeOpsDb();
    const svc = new SharedTaskService(db as never);
    await assert.rejects(
      svc.assign(CLUB, "task-1", "not-a-uuid"),
      (err: unknown) => err instanceof SharedOpsError,
    );
  });
});

describe("SharedTaskService.escalateOverdue", () => {
  function seedOverdue(db: FakeOpsDb) {
    db.tasks.push({
      id: "overdue-1",
      club_id: CLUB,
      title: "Old task",
      status: "open",
      priority: "normal",
      assignee_user_id: MEMBER,
      created_by_user_id: null,
      due_on: "2020-01-01",
      depends_on: [],
      overdue_escalated_at: null,
    });
  }

  it("escalates an overdue task once and notifies the assignee", async () => {
    const db = new FakeOpsDb();
    seedOverdue(db);
    const svc = new SharedTaskService(db as never);

    assert.equal(await svc.escalateOverdue(CLUB), 1);
    assert.equal(db.tasks[0]!.priority, "high");
    assert.ok(db.tasks[0]!.overdue_escalated_at);
    assert.equal(db.notifications.length, 1);
    assert.equal(db.notifications[0]!.recipient_user_id, MEMBER);

    // Second sweep is a no-op: the marker prevents re-notifying.
    assert.equal(await svc.escalateOverdue(CLUB), 0);
    assert.equal(db.notifications.length, 1);
  });

  it("ignores completed and future-dated tasks", async () => {
    const db = new FakeOpsDb();
    db.tasks.push(
      {
        id: "done-1",
        club_id: CLUB,
        title: "Done",
        status: "completed",
        priority: "low",
        due_on: "2020-01-01",
        depends_on: [],
        overdue_escalated_at: null,
      },
      {
        id: "future-1",
        club_id: CLUB,
        title: "Future",
        status: "open",
        priority: "low",
        due_on: "2999-01-01",
        depends_on: [],
        overdue_escalated_at: null,
      },
    );
    const svc = new SharedTaskService(db as never);
    assert.equal(await svc.escalateOverdue(CLUB), 0);
    assert.equal(db.notifications.length, 0);
  });
});
