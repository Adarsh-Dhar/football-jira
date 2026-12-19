import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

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
import { ActionPlanService } from "../../services/action-plan.service.ts";
import { JiraSyncService } from "../../services/jira-sync.service.ts";
import { HttpError } from "../../errors/app-error.ts";

/**
 * Real-Postgres checks for the Jira integration: migrations 012/013,
 * RLS isolation, reject-vs-approve atomicity, the coordination-issue
 * reservation and Jira event ordering. Skips without a test database.
 */
describe("jira integration (real Postgres)", {
  skip: hasTestDatabase ? false : SKIP_REASON,
}, () => {
  let t: TestDatabase;
  let app: PgDatabase;
  let db: any;
  const as = <T>(club: string, fn: () => Promise<T>) => runWithClubContext(club, fn);

  before(async () => {
    t = await createTestDatabase("jira-sync");
    app = createPgDatabase({
      url: t.appUrl, max: 8, ssl: false,
      connectionTimeoutMs: 5000, statementTimeoutMs: 15_000,
      idleInTransactionTimeoutMs: 15_000,
    });
    db = await app.factory();
  });
  after(async () => {
    await app?.close();
    await t?.drop();
  });

  /** change event -> assessment -> N plans, seeded through the owner. */
  async function seed(club: string, planCount = 1, fixtureId = randomUUID()) {
    const ev = await t.owner.query(
      `INSERT INTO impact_change_events
         (club_id, title, source_module, change_type, source_entity_id)
       VALUES ($1,'Kickoff moved','fixture-matchweek-manager','kickoff_changed',$2)
       RETURNING id`, [club, fixtureId]);
    const asmt = await t.owner.query(
      `INSERT INTO impact_impact_assessments (club_id, change_event_id)
       VALUES ($1,$2) RETURNING id`, [club, ev.rows[0].id]);
    const plans: string[] = [];
    for (let i = 0; i < planCount; i++) {
      const p = await t.owner.query(
        `INSERT INTO impact_action_plans
           (club_id, assessment_id, title, department_key, due_on)
         VALUES ($1,$2,$3,'travel','2026-12-24') RETURNING id`,
        [club, asmt.rows[0].id, `Task ${i}`]);
      plans.push(p.rows[0].id);
    }
    return { eventId: ev.rows[0].id as string, plans, fixtureId };
  }

  const planSvc = () => new ActionPlanService(db);
  const syncSvc = () => new JiraSyncService(db);

  it("migrations 012/013 added the expected columns", async () => {
    const r = await t.owner.query(
      `SELECT table_name, column_name FROM information_schema.columns
        WHERE column_name IN ('jira_status','jira_event_at',
          'jira_coordination_key','jira_coordination_token')`);
    const have = r.rows.map((x) => `${x.table_name}.${x.column_name}`);
    for (const c of [
      "impact_action_plans.jira_status", "impact_action_plans.jira_event_at",
      "impact_change_events.jira_coordination_key",
      "impact_change_events.jira_coordination_token",
    ]) assert.ok(have.includes(c), c);
  });

  it("RLS: another club cannot read plans, context or staff map", async () => {
    const { plans } = await seed(CLUB_A);
    await as(CLUB_A, () => syncSvc().applyIssueState(CLUB_A, {
      key: "MDC-1", statusName: "x" }));
    await t.owner.query(
      `UPDATE impact_action_plans SET jira_issue_key='MDC-7' WHERE id=$1`, [plans[0]]);
    await t.owner.query(
      `INSERT INTO impact_jira_staff_map (club_id, department_key, atlassian_account_id)
       VALUES ($1,'travel','acct-a-12345')`, [CLUB_A]);

    assert.ok(await as(CLUB_A, () => syncSvc().contextForIssue(CLUB_A, "MDC-7")));
    assert.equal(await as(CLUB_B, () => syncSvc().contextForIssue(CLUB_B, "MDC-7")), null);
    // Even asking with the WRONG club id inside club B's context returns nothing.
    assert.equal(await as(CLUB_B, () => syncSvc().contextForIssue(CLUB_A, "MDC-7")), null);
    assert.deepEqual(await as(CLUB_B, () => syncSvc().listStaffMap(CLUB_B)), []);
    assert.equal((await as(CLUB_B, () => syncSvc().listStaffMap(CLUB_A))).length, 0);
    // A write from club B for club A's department is rejected by RLS WITH CHECK.
    await assert.rejects(() => as(CLUB_B, () => syncSvc().upsertStaffMap(CLUB_A,
      [{ departmentKey: "kit", atlassianAccountId: "acct-evil-123" }])));
  });

  it("reject wins -> a later approval reservation is refused", async () => {
    const { plans } = await seed(CLUB_A);
    await as(CLUB_A, () => planSvc().reject(CLUB_A, "u1", plans[0]!));
    await assert.rejects(
      () => as(CLUB_A, () => planSvc().beginJiraApproval(CLUB_A, "u2", plans[0]!)),
      (e: any) => /cancelled|status/i.test(String(e?.message ?? e?.code)),
    );
  });

  it("approval reservation wins -> reject is refused while it is live", async () => {
    const { plans } = await seed(CLUB_A);
    const grant = await as(CLUB_A, () => planSvc().beginJiraApproval(CLUB_A, "u1", plans[0]!));
    assert.ok(grant.token);
    await assert.rejects(
      () => as(CLUB_A, () => planSvc().reject(CLUB_A, "u2", plans[0]!)),
      (e: any) => e?.status === 409 || /progress/i.test(String(e?.message)),
    );
    // Releasing the reservation lets the reject through.
    await as(CLUB_A, () => planSvc().releaseJiraApproval(CLUB_A, plans[0]!, grant.token!));
    const done = await as(CLUB_A, () => planSvc().reject(CLUB_A, "u2", plans[0]!));
    assert.equal(done.status, "cancelled");
  });

  it("concurrent reject + approve: exactly one wins, state is consistent", async () => {
    for (let i = 0; i < 15; i++) {
      const { plans } = await seed(CLUB_A);
      const id = plans[0]!;
      const [rej, app1] = await Promise.allSettled([
        as(CLUB_A, () => planSvc().reject(CLUB_A, "u1", id)),
        as(CLUB_A, () => planSvc().beginJiraApproval(CLUB_A, "u2", id)),
      ]);
      const row = (await t.owner.query(
        `SELECT status, jira_approval_token FROM impact_action_plans WHERE id=$1`, [id])).rows[0];
      const rejected = rej.status === "fulfilled";
      const reserved = app1.status === "fulfilled";
      assert.equal(rejected && reserved, false, "both succeeded");
      assert.equal(rejected || reserved, true, "neither succeeded");
      if (rejected) assert.equal(row.status, "cancelled");
      else { assert.notEqual(row.status, "cancelled"); assert.ok(row.jira_approval_token); }
    }
  });

  it("a Jira link cannot be written onto a plan cancelled meanwhile", async () => {
    const { plans } = await seed(CLUB_A);
    const grant = await as(CLUB_A, () => planSvc().beginJiraApproval(CLUB_A, "u1", plans[0]!));
    // Simulate the lock going stale then the plan being rejected elsewhere.
    await t.owner.query(
      `UPDATE impact_action_plans SET status='cancelled',
         jira_approval_started_at = now() - interval '1 hour' WHERE id=$1`, [plans[0]]);
    await assert.rejects(() => as(CLUB_A, () => planSvc().update(CLUB_A, "u1", plans[0]!, {
      jiraIssueKey: "MDC-9", jiraApprovalToken: grant.token!,
    })));
    const row = (await t.owner.query(
      `SELECT jira_issue_key FROM impact_action_plans WHERE id=$1`, [plans[0]])).rows[0];
    assert.equal(row.jira_issue_key, null);
  });

  it("coordination reservation: parallel approvers create at most one issue", async () => {
    const { eventId } = await seed(CLUB_A, 5);
    const results = await Promise.all(
      Array.from({ length: 5 }, () =>
        as(CLUB_A, () => syncSvc().beginCoordination(CLUB_A, eventId, randomUUID()))),
    );
    const holders = results.filter((r) => r.token);
    assert.equal(holders.length, 1, "exactly one reservation holder");
    assert.equal(results.filter((r) => r.inProgress).length, 4);

    const h = holders[0]!;
    // A stranger's token cannot link.
    await assert.rejects(
      () => as(CLUB_A, () => syncSvc().linkCoordinationIssue(CLUB_A, eventId, "MDC-50", randomUUID())),
      (e: unknown) => e instanceof HttpError && e.status === 409,
    );
    const linked = await as(CLUB_A, () =>
      syncSvc().linkCoordinationIssue(CLUB_A, eventId, "MDC-50", h.token!));
    assert.deepEqual(linked, { key: "MDC-50", duplicateCreated: false });

    // Afterwards everyone sees the one key; nobody can overwrite it.
    const again = await as(CLUB_A, () => syncSvc().beginCoordination(CLUB_A, eventId, randomUUID()));
    assert.equal(again.key, "MDC-50");
    const dup = await as(CLUB_A, () =>
      syncSvc().linkCoordinationIssue(CLUB_A, eventId, "MDC-51", h.token!));
    assert.deepEqual(dup, { key: "MDC-50", duplicateCreated: true });
  });

  it("a stale coordination reservation can be taken over; release frees it", async () => {
    const { eventId } = await seed(CLUB_A);
    const a = await as(CLUB_A, () => syncSvc().beginCoordination(CLUB_A, eventId, randomUUID()));
    await as(CLUB_A, () => syncSvc().releaseCoordination(CLUB_A, eventId, a.token!));
    const b = await as(CLUB_A, () => syncSvc().beginCoordination(CLUB_A, eventId, randomUUID()));
    assert.ok(b.token);
    await t.owner.query(
      `UPDATE impact_change_events SET jira_coordination_started_at = now() - interval '1 hour'
        WHERE id=$1`, [eventId]);
    const c = await as(CLUB_A, () => syncSvc().beginCoordination(CLUB_A, eventId, randomUUID()));
    assert.ok(c.token);
  });

  async function linked(status = "in_progress") {
    const { plans } = await seed(CLUB_A);
    await t.owner.query(
      `UPDATE impact_action_plans SET jira_issue_key=$2, status=$3 WHERE id=$1`,
      [plans[0], `MDC-${Math.floor(Math.random() * 9e5) + 100}`, status]);
    const key = (await t.owner.query(
      `SELECT jira_issue_key FROM impact_action_plans WHERE id=$1`, [plans[0]])).rows[0].jira_issue_key;
    return { id: plans[0]!, key: key as string };
  }
  const row = async (id: string) =>
    (await t.owner.query(`SELECT * FROM impact_action_plans WHERE id=$1`, [id])).rows[0];

  it("events: duplicates are idempotent; out-of-order older events are dropped", async () => {
    const { id, key } = await linked("open");
    const done = { key, statusName: "Done", statusCategory: "done" as const,
      assigneeAccountId: "acct-1", dueOn: "2026-12-30" };
    const prog = { key, statusName: "In Progress", statusCategory: "indeterminate" as const,
      assigneeAccountId: "acct-1", dueOn: "2026-12-30" };

    // Newest (Done @ t=2000) arrives first, then an older In Progress (t=1000).
    await as(CLUB_A, () => syncSvc().applyIssueState(CLUB_A, { ...done, eventAt: 2000 }));
    await as(CLUB_A, () => syncSvc().applyIssueState(CLUB_A, { ...prog, eventAt: 1000 }));
    let r = await row(id);
    assert.equal(r.status, "done");
    assert.equal(r.jira_status, "Done");

    // Duplicate delivery of the same Done event changes nothing.
    await as(CLUB_A, () => syncSvc().applyIssueState(CLUB_A, { ...done, eventAt: 2000 }));
    r = await row(id);
    assert.equal(r.status, "done");
    assert.equal(String(r.jira_due_on instanceof Date ? r.jira_due_on.toISOString() : r.jira_due_on).slice(0, 10), "2026-12-30");
  });

  it("Jira Done completes the plan only; reopening flags review, never un-completes", async () => {
    const { id, key } = await linked("in_progress");
    await as(CLUB_A, () => syncSvc().applyIssueState(CLUB_A, {
      key, statusName: "Done", statusCategory: "done", eventAt: 10 }));
    assert.equal((await row(id)).status, "done");
    await as(CLUB_A, () => syncSvc().applyIssueState(CLUB_A, {
      key, statusName: "In Progress", statusCategory: "indeterminate", eventAt: 20 }));
    const r = await row(id);
    assert.equal(r.status, "done");
    assert.equal(r.jira_needs_review, true);
  });

  it("deleted issue flags review and keeps the key; wrong club never matches", async () => {
    const { id, key } = await linked("open");
    assert.equal(await as(CLUB_B, () => syncSvc().applyIssueState(CLUB_B, { key, deleted: true })), false);
    assert.equal(await as(CLUB_A, () => syncSvc().applyIssueState(CLUB_A, { key, deleted: true })), true);
    const r = await row(id);
    assert.equal(r.jira_needs_review, true);
    assert.equal(r.jira_issue_key, key);
    assert.equal(r.status, "open");
  });

  it("staff invites: accept activates the mapping, wrong account is refused", async () => {
    const created = await as(CLUB_A, () => syncSvc().createStaffInvite(CLUB_A, {
      departmentKey: "facilities",
      inviteEmail: "sam@example.com",
      atlassianAccountId: "acct-sam-1",
      invitedBy: "admin-user",
    }));
    assert.equal(created.length, 1);
    assert.equal(created[0]!.inviteEmail, "sam@example.com");
    const inviteId = created[0]!.id;

    // Pending only - the staff map stays empty until acceptance.
    assert.deepEqual(
      (await as(CLUB_A, () => syncSvc().listStaffMap(CLUB_A)))
        .filter((m) => m.departmentKey === "facilities"),
      [],
    );
    assert.equal(
      (await as(CLUB_A, () => syncSvc().listMyStaffInvites(CLUB_A, "acct-sam-1"))).length,
      1,
    );
    assert.equal(
      (await as(CLUB_A, () => syncSvc().listMyStaffInvites(CLUB_A, "acct-other"))).length,
      0,
    );

    // A different Atlassian account cannot answer the invite.
    await assert.rejects(
      () => as(CLUB_A, () => syncSvc().respondToStaffInvite(CLUB_A, inviteId, "acct-other", true)),
      (e: unknown) => e instanceof HttpError && e.status === 404,
    );

    const done = await as(CLUB_A, () =>
      syncSvc().respondToStaffInvite(CLUB_A, inviteId, "acct-sam-1", true));
    assert.deepEqual(done, { status: "accepted", departmentKey: "facilities" });

    const map = await as(CLUB_A, () => syncSvc().listStaffMap(CLUB_A));
    assert.equal(
      map.find((m) => m.departmentKey === "facilities")?.atlassianAccountId,
      "acct-sam-1",
    );
    // Answered invites leave the pending inbox and cannot be replayed.
    assert.equal(
      (await as(CLUB_A, () => syncSvc().listMyStaffInvites(CLUB_A, "acct-sam-1"))).length,
      0,
    );
    await assert.rejects(
      () => as(CLUB_A, () => syncSvc().respondToStaffInvite(CLUB_A, inviteId, "acct-sam-1", true)),
      (e: unknown) => e instanceof HttpError && e.status === 404,
    );
  });

  it("staff invites: decline closes it; re-invite refreshes the pending row", async () => {
    const first = await as(CLUB_A, () => syncSvc().createStaffInvite(CLUB_A, {
      departmentKey: "kit-equipment",
      inviteEmail: "kim@example.com",
      atlassianAccountId: "acct-kim-1",
    }));
    const inviteId = first[0]!.id;

    const declined = await as(CLUB_A, () =>
      syncSvc().respondToStaffInvite(CLUB_A, inviteId, "acct-kim-1", false));
    assert.equal(declined.status, "declined");
    assert.deepEqual(
      (await as(CLUB_A, () => syncSvc().listStaffMap(CLUB_A)))
        .filter((m) => m.departmentKey === "kit-equipment"),
      [],
    );

    // A fresh invite for the same department creates a new pending row.
    const second = await as(CLUB_A, () => syncSvc().createStaffInvite(CLUB_A, {
      departmentKey: "kit-equipment",
      inviteEmail: "kim@example.com",
      atlassianAccountId: "acct-kim-1",
    }));
    assert.equal(second.length, 1);
    assert.notEqual(second[0]!.id, inviteId);

    // Admin revoke removes only the pending row.
    await as(CLUB_A, () => syncSvc().revokeStaffInvite(CLUB_A, second[0]!.id));
    assert.equal(
      (await as(CLUB_A, () => syncSvc().listStaffInvites(CLUB_A)))
        .filter((i) => i.departmentKey === "kit-equipment").length,
      0,
    );
  });

  it("staff invites are club-isolated", async () => {
    await as(CLUB_A, () => syncSvc().createStaffInvite(CLUB_A, {
      departmentKey: "communications",
      inviteEmail: "sam@example.com",
      atlassianAccountId: "acct-sam-9",
    }));
    assert.equal(await as(CLUB_B, () => syncSvc().listStaffInvites(CLUB_B)).then((r) => r.length), 0);
    assert.equal(
      (await as(CLUB_B, () => syncSvc().listMyStaffInvites(CLUB_B, "acct-sam-9"))).length,
      0,
    );
    // Club B cannot answer club A's invite even knowing its id.
    const mine = await as(CLUB_A, () => syncSvc().listStaffInvites(CLUB_A));
    const invite = mine.find((i) => i.departmentKey === "communications")!;
    await assert.rejects(
      () => as(CLUB_B, () => syncSvc().respondToStaffInvite(CLUB_B, invite.id, "acct-sam-9", true)),
      (e: unknown) => e instanceof HttpError && e.status === 404,
    );
  });

  it("assignment and due-date changes are mirrored, including clearing", async () => {
    const { id, key } = await linked("open");
    await as(CLUB_A, () => syncSvc().applyIssueState(CLUB_A, {
      key, assigneeAccountId: "acct-9", dueOn: "2026-12-31", eventAt: 5 }));
    let r = await row(id);
    assert.equal(r.jira_assignee_account_id, "acct-9");
    await as(CLUB_A, () => syncSvc().applyIssueState(CLUB_A, {
      key, assigneeAccountId: null, dueOn: null, eventAt: 6 }));
    r = await row(id);
    assert.equal(r.jira_assignee_account_id, null);
    assert.equal(r.jira_due_on, null);
  });
});
