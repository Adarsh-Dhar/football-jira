import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  createPgDatabase,
  runWithClubContext,
  type PgDatabase,
} from "../../../../shared/database/index.ts";
import type { DomainEventEnvelope } from "../../../../shared/events/index.ts";
import {
  CLUB_A,
  CLUB_B,
  SKIP_REASON,
  createTestDatabase,
  hasTestDatabase,
  type TestDatabase,
} from "../../../../db/tests/helpers.ts";
import { evaluateDomainEvent } from "../../services/rule-engine.ts";

/**
 * Rule-engine workflow tests against real Postgres: an enabled rule
 * fires on a matching domain event, idempotent run creation via
 * dedupe_key, auto-executable actions run immediately, sensitive
 * actions park as proposed actions awaiting human approval, and
 * non-matching clubs/events are ignored.
 */
describe("automation rule engine (real Postgres)", {
  skip: hasTestDatabase ? false : SKIP_REASON,
}, () => {
  let t: TestDatabase;
  let app: PgDatabase;

  const RULE_NOTIFY = "dddddddd-0000-4000-8000-0000000000a1";
  const RULE_APPROVAL = "dddddddd-0000-4000-8000-0000000000a2";
  const RULE_OTHER_CLUB = "dddddddd-0000-4000-8000-0000000000a3";

  function event(
    name: string,
    overrides: Partial<DomainEventEnvelope> = {},
  ): DomainEventEnvelope {
    return {
      eventId: `evt-${Math.random().toString(36).slice(2)}`,
      eventName: name,
      eventVersion: 1,
      occurredAt: new Date().toISOString(),
      clubId: CLUB_A,
      aggregateType: "invoices",
      aggregateId: "eeeeeeee-0000-4000-8000-0000000000e1",
      correlationId: "corr-1",
      payload: { invoiceRef: "INV-1", amount: 100 },
      ...overrides,
    };
  }

  before(async () => {
    t = await createTestDatabase("autom-rule-engine");
    app = createPgDatabase({
      url: t.appUrl,
      max: 4,
      ssl: false,
      connectionTimeoutMs: 5000,
      statementTimeoutMs: 15_000,
      idleInTransactionTimeoutMs: 15_000,
    });

    await t.owner.query(
      `INSERT INTO autom_automation_rules
         (id, club_id, title, trigger_event, definition, status)
       VALUES
         ($1, $3, 'Notify on paid invoice', 'fin.invoice.paid',
          $4::jsonb, 'enabled'),
         ($2, $3, 'Escalate large invoice', 'fin.invoice.paid',
          $5::jsonb, 'enabled'),
         ('dddddddd-0000-4000-8000-0000000000a4', $6,
          'Other club rule', 'fin.invoice.paid',
          '{"action":{"type":"send_notification","params":{"title":"x"}}}'::jsonb,
          'enabled')`,
      [
        RULE_NOTIFY,
        RULE_APPROVAL,
        CLUB_A,
        JSON.stringify({
          action: {
            type: "send_notification",
            params: { title: "Invoice paid", body: "INV-1 settled" },
          },
        }),
        JSON.stringify({
          conditions: { "payload.invoiceRef": "INV-1" },
          action: {
            type: "request_approval",
            params: { title: "Approve write-off", description: "Large invoice" },
          },
        }),
        CLUB_B,
      ],
    );
    void RULE_OTHER_CLUB;
  });

  after(async () => {
    await app.close();
    await t.drop();
  });

  const evaluate = (clubId: string, evt: DomainEventEnvelope) =>
    runWithClubContext(clubId, async () => {
      const db = await app.factory();
      return evaluateDomainEvent(db, evt);
    });

  it("executes an auto-executable action and completes the run", async () => {
    const evt = event("fin.invoice.paid");
    const result = await evaluate(CLUB_A, evt);

    assert.equal(result.rulesMatched, 2);
    assert.equal(result.executed, 1);
    assert.equal(result.awaitingApproval, 1);

    const runs = await t.owner.query(
      `SELECT status, attempts FROM autom_workflow_runs
       WHERE club_id = $1 ORDER BY created_at`,
      [CLUB_A],
    );
    assert.equal(runs.rows.length, 2);
    const statuses = runs.rows.map((r) => r.status).sort();
    assert.deepEqual(statuses, ["awaiting_approval", "completed"]);

    const notif = await t.owner.query(
      `SELECT title, source_module FROM shared_notifications
       WHERE club_id = $1 AND source_module = 'ai-automation'`,
      [CLUB_A],
    );
    assert.equal(notif.rows.length, 1);
    assert.equal(notif.rows[0].title, "Invoice paid");

    const proposed = await t.owner.query(
      `SELECT action_type, run_id FROM autom_proposed_actions
       WHERE club_id = $1`,
      [CLUB_A],
    );
    assert.equal(proposed.rows.length, 1);
    assert.equal(proposed.rows[0].action_type, "request_approval");
  });

  it("is idempotent: a redelivered event creates no duplicate run", async () => {
    const evt = event("fin.invoice.paid", { eventId: "evt-dupe-1" });
    const first = await evaluate(CLUB_A, evt);
    const second = await evaluate(CLUB_A, evt);
    // Same eventId => same dedupe key => second pass inserts nothing.
    assert.equal(first.runsCreated, 2);
    assert.equal(second.runsCreated, 0);

    const count = await t.owner.query(
      `SELECT COUNT(*)::text AS n FROM autom_workflow_runs
       WHERE club_id = $1`,
      [CLUB_A],
    );
    assert.equal(count.rows[0].n, "4"); // 2 from first test + 2 here
  });

  it("ignores events for clubs without matching rules", async () => {
    const evt = event("fin.invoice.paid", { clubId: CLUB_B });
    const result = await evaluate(CLUB_B, evt);
    assert.equal(result.rulesMatched, 1); // the CLUB_B rule
    assert.equal(result.executed, 1);

    const other = await evaluate(CLUB_A, event("squad.player.updated"));
    assert.equal(other.rulesMatched, 0);
  });
});
