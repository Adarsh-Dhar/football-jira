import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { DomainEventEnvelope } from "../../../../shared/events/index.ts";
import {
  evaluateDomainEvent,
  triggerMatches,
} from "../../services/rule-engine.ts";
import type { SqlClient } from "../../../academy-youth-development/database/index.ts";

/**
 * Minimal in-memory SqlClient covering exactly the statements
 * emitted by the rule engine: enabled-rule select, idempotent
 * workflow-run insert, proposed-action insert, run status updates
 * and the shared_notifications insert used by the
 * send_notification handler.
 */
const CLUB = "club-1";

type Row = Record<string, unknown>;

class FakeEngineDb {
  rules: Row[] = [];
  runs: Row[] = [];
  actions: Row[] = [];
  notifications: Row[] = [];
  private seq = 0;

  seedRule(row: Row) {
    this.rules.push({
      id: `rule-${++this.seq}`,
      club_id: CLUB,
      title: "Rule",
      trigger_event: null,
      definition: null,
      status: "enabled",
      ...row,
    });
    return this.rules[this.rules.length - 1]!;
  }

  async query(text: string, params: unknown[] = []) {
    const sql = text.replace(/\s+/g, " ").trim();

    if (
      sql.startsWith(
        "SELECT id, club_id, title, trigger_event, definition, status FROM autom_automation_rules",
      )
    ) {
      return {
        rows: this.rules.filter(
          (r) => r.club_id === params[0] && r.status === "enabled",
        ),
      };
    }

    if (sql.startsWith("INSERT INTO autom_workflow_runs")) {
      const [clubId, title, ruleId, subjectId, dedupeKey] = params as string[];
      if (
        dedupeKey &&
        this.runs.some(
          (r) => r.club_id === clubId && r.dedupe_key === dedupeKey,
        )
      ) {
        return { rows: [] };
      }
      const row = {
        id: `run-${++this.seq}`,
        club_id: clubId,
        title,
        rule_id: ruleId,
        subject_id: subjectId,
        status: "running",
        dedupe_key: dedupeKey,
      };
      this.runs.push(row);
      return { rows: [{ id: row.id, status: row.status }] };
    }

    if (sql.startsWith("INSERT INTO autom_proposed_actions")) {
      const [clubId, title, runId, actionType, payload] = params as string[];
      this.actions.push({
        id: `action-${++this.seq}`,
        club_id: clubId,
        title,
        run_id: runId,
        action_type: actionType,
        payload: payload ? JSON.parse(payload) : null,
        status: "proposed",
      });
      return { rows: [] };
    }

    if (sql.startsWith("UPDATE autom_workflow_runs")) {
      const row = this.runs.find(
        (r) => r.club_id === params[0] && r.id === params[1],
      );
      if (row) {
        row.status = params[2];
        if (params[3]) row.result = JSON.parse(String(params[3]));
        if (params[4] !== undefined) row.last_error = params[4];
      }
      return { rows: [] };
    }

    if (sql.startsWith("INSERT INTO shared_notifications")) {
      const [
        clubId,
        recipientUserId,
        type,
        title,
        body,
        link,
        channel,
        sourceModule,
        sourceRef,
      ] = params as (string | null)[];
      const row = {
        id: `notif-${++this.seq}`,
        club_id: clubId,
        recipient_user_id: recipientUserId,
        type,
        title,
        body,
        link,
        channel,
        delivered_at: channel === "in_app" ? new Date().toISOString() : null,
        read_at: null,
        source_module: sourceModule,
        source_ref: sourceRef,
      };
      this.notifications.push(row);
      return { rows: [{ ...row }] };
    }

    throw new Error(`FakeEngineDb: unhandled query: ${sql}`);
  }
}

function makeEvent(
  name: string,
  overrides: Partial<DomainEventEnvelope> = {},
): DomainEventEnvelope {
  return {
    eventId: "evt-1",
    eventName: name,
    eventVersion: 1,
    occurredAt: new Date().toISOString(),
    clubId: CLUB,
    aggregateType: "invoices",
    aggregateId: "agg-1",
    correlationId: "corr-1",
    payload: { status: "paid", ref: "INV-9" },
    ...overrides,
  };
}

const svc = (db: FakeEngineDb) =>
  ({ query: db.query.bind(db) }) as unknown as SqlClient;

describe("triggerMatches", () => {
  it("matches exact names, prefixes, wildcards and star", () => {
    assert.equal(triggerMatches("fin.invoice.paid", "fin.invoice.paid"), true);
    assert.equal(triggerMatches("fin.*", "fin.invoice.paid"), true);
    assert.equal(triggerMatches("fin.", "fin.invoice.paid"), true);
    assert.equal(triggerMatches("*", "anything.at.all"), true);
    assert.equal(triggerMatches("squad.*", "fin.invoice.paid"), false);
    assert.equal(triggerMatches(null, "fin.invoice.paid"), false);
    assert.equal(triggerMatches("", "fin.invoice.paid"), false);
  });
});

describe("evaluateDomainEvent", () => {
  it("executes an auto-executable action and completes the run", async () => {
    const db = new FakeEngineDb();
    db.seedRule({
      trigger_event: "fin.invoice.*",
      definition: JSON.stringify({
        action: {
          type: "send_notification",
          params: { title: "Invoice paid", body: "Settled" },
        },
      }),
    });

    const result = await evaluateDomainEvent(
      svc(db),
      makeEvent("fin.invoice.paid"),
    );

    assert.equal(result.rulesMatched, 1);
    assert.equal(result.executed, 1);
    assert.equal(result.runsCreated, 1);
    assert.equal(db.runs[0]!.status, "completed");
    assert.equal(db.notifications.length, 1);
    assert.equal(db.notifications[0]!.title, "Invoice paid");
    assert.equal(db.actions.length, 0);
  });

  it("parks non-auto-executable actions as proposed actions", async () => {
    const db = new FakeEngineDb();
    db.seedRule({
      trigger_event: "fin.invoice.paid",
      definition: JSON.stringify({
        action: {
          type: "request_approval",
          params: { title: "Approve write-off" },
        },
      }),
    });

    const result = await evaluateDomainEvent(
      svc(db),
      makeEvent("fin.invoice.paid"),
    );

    assert.equal(result.awaitingApproval, 1);
    assert.equal(result.executed, 0);
    assert.equal(db.runs[0]!.status, "awaiting_approval");
    assert.equal(db.actions.length, 1);
    assert.equal(db.actions[0]!.action_type, "request_approval");
    // Resolved params are frozen into the proposed payload.
    const payload = db.actions[0]!.payload as {
      action: { params: { title: string } };
    };
    assert.equal(payload.action.params.title, "Approve write-off");
  });

  it("honours rule conditions against the event payload", async () => {
    const db = new FakeEngineDb();
    db.seedRule({
      trigger_event: "fin.invoice.paid",
      definition: JSON.stringify({
        conditions: { status: "paid" },
        action: {
          type: "send_notification",
          params: { title: "Matched" },
        },
      }),
    });

    const hit = await evaluateDomainEvent(
      svc(db),
      makeEvent("fin.invoice.paid", { payload: { status: "paid" } }),
    );
    assert.equal(hit.executed, 1);

    const miss = await evaluateDomainEvent(
      svc(db),
      makeEvent("fin.invoice.paid", {
        eventId: "evt-2",
        payload: { status: "disputed" },
      }),
    );
    assert.equal(miss.rulesMatched, 0);
    assert.equal(miss.runsCreated, 0);
  });

  it("is idempotent across redelivered events", async () => {
    const db = new FakeEngineDb();
    db.seedRule({
      trigger_event: "fin.invoice.paid",
      definition: JSON.stringify({
        action: {
          type: "send_notification",
          params: { title: "Once" },
        },
      }),
    });
    const evt = makeEvent("fin.invoice.paid", { eventId: "evt-same" });
    const first = await evaluateDomainEvent(svc(db), evt);
    const second = await evaluateDomainEvent(svc(db), evt);
    assert.equal(first.runsCreated, 1);
    assert.equal(second.runsCreated, 0);
    assert.equal(db.runs.length, 1);
  });

  it("records failures on the run instead of throwing", async () => {
    const db = new FakeEngineDb();
    db.seedRule({
      trigger_event: "fin.invoice.paid",
      definition: JSON.stringify({
        action: { type: "send_notification", params: {} }, // no title
      }),
    });
    const result = await evaluateDomainEvent(
      svc(db),
      makeEvent("fin.invoice.paid"),
    );
    assert.equal(result.failed, 1);
    assert.equal(db.runs[0]!.status, "failed");
    assert.match(String(db.runs[0]!.last_error), /title/);
  });

  it("never executes action types outside the allowlist", async () => {
    const db = new FakeEngineDb();
    db.seedRule({
      trigger_event: "fin.invoice.paid",
      definition: JSON.stringify({
        action: { type: "delete_everything", params: {} },
      }),
    });
    const result = await evaluateDomainEvent(
      svc(db),
      makeEvent("fin.invoice.paid"),
    );
    // Unknown types always require human approval first.
    assert.equal(result.awaitingApproval, 1);
    assert.equal(result.executed, 0);
    assert.equal(db.notifications.length, 0);
  });
});
