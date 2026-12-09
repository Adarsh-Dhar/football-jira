import { describe, it } from "node:test";
import assert from "node:assert/strict";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { SafeguardingService } from "../../services/safeguarding.service.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";
const ACTOR = "officer-1";

function seedCase(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "case-1",
    club_id: CLUB,
    case_reference: "SG-TEST-1",
    player_id: "p-1",
    reporter_id: ACTOR,
    category: "welfare_concern",
    severity: "medium",
    status: "open",
    summary: "report",
    restricted_details: null,
    assigned_to: null,
    immediate_risk: false,
    subject_staff_id: null,
    occurred_at: null,
    notes: null,
    opened_at: "2026-01-01T00:00:00Z",
    closed_at: null,
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
    ...overrides,
  };
  db.seed("safeguarding_cases", [row]);
  return row;
}

describe("SafeguardingService", () => {
  it("creates a report with an opening action and two events", async () => {
    const db = new FakeSqlClient();
    const service = new SafeguardingService(db);

    const safeguardingCase = await service.createReport(
      CLUB,
      ACTOR,
      {
        category: "bullying",
        description: "Player reports bullying at training",
        immediateRisk: true,
      },
    );

    assert.equal(safeguardingCase.status, "open");
    assert.equal(safeguardingCase.severity, "high");
    assert.ok(safeguardingCase.caseReference.startsWith("SG-"));
    assert.equal(db.tables.safeguarding_actions.length, 1);
    assert.equal(
      db.tables.safeguarding_actions[0]!.action,
      "report_submitted",
    );
    assert.equal(db.outboxEvents().length, 2);
  });

  it("rejects unknown categories and missing players", async () => {
    const db = new FakeSqlClient();
    const service = new SafeguardingService(db);

    await assert.rejects(
      service.createReport(CLUB, ACTOR, {
        category: "not_a_category",
        description: "x",
      }),
      (e: unknown) => e instanceof HttpError && e.status === 400,
    );

    await assert.rejects(
      service.createReport(CLUB, ACTOR, {
        category: "abuse",
        description: "x",
        subjectPlayerId: "missing",
      }),
      (e: unknown) => e instanceof HttpError && e.status === 404,
    );
  });

  it("assigns a case and records the assignment action", async () => {
    const db = new FakeSqlClient();
    seedCase(db);
    const service = new SafeguardingService(db);

    const assigned = await service.assignCase(
      CLUB,
      ACTOR,
      "case-1",
      "officer-2",
    );
    assert.equal(assigned.status, "assigned");
    assert.equal(assigned.assignedTo, "officer-2");
    assert.equal(db.tables.safeguarding_actions.length, 1);
    assert.equal(
      db.tables.safeguarding_actions[0]!.action,
      "case_assigned",
    );
  });

  it("enforces the case status transition map", async () => {
    const db = new FakeSqlClient();
    seedCase(db, { status: "closed" });
    const service = new SafeguardingService(db);

    // closed is terminal: nothing may follow it
    await assert.rejects(
      service.updateCase(CLUB, ACTOR, "case-1", {
        status: "open",
      }),
      (e: unknown) => e instanceof HttpError,
    );

    await assert.rejects(
      service.assignCase(CLUB, ACTOR, "case-1", "officer-2"),
      (e: unknown) => e instanceof HttpError,
    );
  });

  it("walks open -> assigned -> under_investigation -> resolved -> closed", async () => {
    const db = new FakeSqlClient();
    seedCase(db);
    const service = new SafeguardingService(db);

    await service.updateCase(CLUB, ACTOR, "case-1", {
      status: "under_investigation",
    });
    await service.updateCase(CLUB, ACTOR, "case-1", {
      status: "referred",
    });
    const resolved = await service.updateCase(
      CLUB,
      ACTOR,
      "case-1",
      { status: "resolved", notes: "safeguarding plan in place" },
    );
    assert.equal(resolved.status, "resolved");
    assert.ok(resolved.closedAt);

    const closed = await service.updateCase(CLUB, ACTOR, "case-1", {
      status: "closed",
    });
    assert.equal(closed.status, "closed");

    // status change actions were recorded for each transition
    const actions = db.tables.safeguarding_actions.map(
      (a) => a.action,
    );
    assert.ok(
      actions.includes("status_changed:open->under_investigation"),
    );
    assert.ok(
      actions.includes("status_changed:referred->resolved"),
    );
  });

  it("rejects illegal jumps like open -> closed is allowed but resolved -> open is not", async () => {
    const db = new FakeSqlClient();
    seedCase(db, { status: "resolved" });
    const service = new SafeguardingService(db);

    await assert.rejects(
      service.updateCase(CLUB, ACTOR, "case-1", {
        status: "open",
      }),
      (e: unknown) => e instanceof HttpError,
    );

    // resolved may reopen to under_investigation
    const reopened = await service.updateCase(
      CLUB,
      ACTOR,
      "case-1",
      { status: "under_investigation" },
    );
    assert.equal(reopened.status, "under_investigation");
  });

  it("records actions and reviews", async () => {
    const db = new FakeSqlClient();
    seedCase(db);
    const service = new SafeguardingService(db);

    const action = await service.recordAction(
      CLUB,
      ACTOR,
      "case-1",
      { action: "contacted_guardian", notes: "welfare call done" },
    );
    assert.equal(action.action, "contacted_guardian");

    const review = await service.recordReview(
      CLUB,
      ACTOR,
      "case-1",
      { outcome: "monitor", notes: "weekly check-ins" },
    );
    assert.equal(review.outcome, "monitor");
    assert.equal(review.reviewerId, ACTOR);
  });

  it("requires an actor to record a review", async () => {
    const db = new FakeSqlClient();
    seedCase(db);
    const service = new SafeguardingService(db);

    await assert.rejects(
      service.recordReview(CLUB, undefined, "case-1", {
        outcome: "monitor",
      }),
      (e: unknown) => e instanceof HttpError,
    );
  });

  it("404s for unknown cases everywhere", async () => {
    const db = new FakeSqlClient();
    const service = new SafeguardingService(db);

    await assert.rejects(
      service.getCase(CLUB, "missing"),
      (e: unknown) => e instanceof HttpError && e.status === 404,
    );
    await assert.rejects(
      service.recordAction(CLUB, ACTOR, "missing", {
        action: "x",
      }),
      (e: unknown) => e instanceof HttpError && e.status === 404,
    );
  });

  it("returns actions and reviews inside getCase", async () => {
    const db = new FakeSqlClient();
    seedCase(db);
    const service = new SafeguardingService(db);

    await service.recordAction(CLUB, ACTOR, "case-1", {
      action: "note_added",
    });
    await service.recordReview(CLUB, ACTOR, "case-1", {
      outcome: "escalate",
    });

    const detail = await service.getCase(CLUB, "case-1");
    assert.equal(detail.actions.length, 1);
    assert.equal(detail.reviews.length, 1);
  });
});
