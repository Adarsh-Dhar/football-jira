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
import { ProposedActionsService } from "../../services/proposed-actions.service.ts";

/**
 * Approved-automation workflow against real Postgres: a proposed
 * action parked by the rule engine executes its allowlisted handler
 * only after a human approves it - approval flips the action to
 * 'approved', runs the action, and marks the workflow run
 * 'completed'. Rejection executes nothing.
 */
describe("approved automation execution (real Postgres)", {
  skip: hasTestDatabase ? false : SKIP_REASON,
}, () => {
  let t: TestDatabase;
  let app: PgDatabase;

  const RUN = "88888888-0000-4000-8000-0000000000a1";
  const ACTION = "88888888-0000-4000-8000-0000000000a2";
  const REJECTED_ACTION = "88888888-0000-4000-8000-0000000000a3";
  const REJECTED_RUN = "88888888-0000-4000-8000-0000000000a4";
  const ACTOR = "ffffffff-0000-4000-8000-000000000001";

  before(async () => {
    t = await createTestDatabase("autom-approved-execution");
    app = createPgDatabase({
      url: t.appUrl,
      max: 4,
      ssl: false,
      connectionTimeoutMs: 5000,
      statementTimeoutMs: 15_000,
      idleInTransactionTimeoutMs: 15_000,
    });

    await t.owner.query(
      `INSERT INTO autom_workflow_runs (id, club_id, title, status)
       VALUES ($1, $3, 'Escalate large invoice', 'awaiting_approval'),
              ($2, $3, 'Rejected escalation', 'awaiting_approval')`,
      [RUN, REJECTED_RUN, CLUB_A],
    );
    await t.owner.query(
      `INSERT INTO autom_proposed_actions
         (id, club_id, title, run_id, action_type, payload, status)
       VALUES
         ($1, $4, 'Request approval for write-off', $5,
          'send_notification',
          $6::jsonb, 'proposed'),
         ($2, $4, 'Rejected notification', $7,
          'send_notification',
          $6::jsonb, 'proposed'),
         ($3, $4, 'Manual action, no run', NULL,
          'send_notification',
          $6::jsonb, 'proposed')`,
      [
        ACTION,
        REJECTED_ACTION,
        "88888888-0000-4000-8000-0000000000a5",
        CLUB_A,
        RUN,
        JSON.stringify({
          action: {
            type: "send_notification",
            params: { title: "Finance escalation", body: "INV-9 needs sign-off" },
          },
          eventName: "fin.invoice.paid",
        }),
        REJECTED_RUN,
      ],
    );
  });

  after(async () => {
    await app.close();
    await t.drop();
  });

  const withClub = <T>(fn: (svc: ProposedActionsService) => Promise<T>) =>
    runWithClubContext(CLUB_A, async () => {
      const db = await app.factory();
      return fn(new ProposedActionsService(db));
    });

  it("executes the allowlisted action on approval", async () => {
    const approved = await withClub((svc) =>
      svc.approve(CLUB_A, ACTOR, ACTION),
    );
    assert.equal(approved.status, "approved");

    const notif = await t.owner.query(
      `SELECT title, body FROM shared_notifications
       WHERE club_id = $1 AND title = 'Finance escalation'`,
      [CLUB_A],
    );
    assert.equal(notif.rows.length, 1);
    assert.equal(notif.rows[0].body, "INV-9 needs sign-off");

    const run = await t.owner.query(
      `SELECT status, result FROM autom_workflow_runs WHERE id = $1`,
      [RUN],
    );
    assert.equal(run.rows[0].status, "completed");
    assert.ok(run.rows[0].result);
  });

  it("does not execute anything when the action is rejected", async () => {
    const rejected = await withClub((svc) =>
      svc.reject(CLUB_A, ACTOR, REJECTED_ACTION),
    );
    assert.equal(rejected.status, "rejected");

    const run = await t.owner.query(
      `SELECT status FROM autom_workflow_runs WHERE id = $1`,
      [REJECTED_RUN],
    );
    assert.equal(run.rows[0].status, "awaiting_approval");

    const extra = await t.owner.query(
      `SELECT COUNT(*)::text AS n FROM shared_notifications
       WHERE club_id = $1`,
      [CLUB_A],
    );
    // Still only the single notification from the approved action.
    assert.equal(extra.rows[0].n, "1");
  });
});
