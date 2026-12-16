import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { SessionPlanService } from "../../services/session-plan.service.ts";
import { COACH_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedSession(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "sess-1",
    club_id: CLUB,
    title: "Tuesday Training",
    session_date: "2026-03-10",
    start_time: "18:00",
    location: null,
    focus: null,
    status: "planned",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("coach_sessions", [row]);
  return row;
}

function seedPlan(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "plan-1",
    club_id: CLUB,
    session_id: "sess-1",
    objectives: "Improve buildup play",
    drills: null,
    status: "draft",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("coach_session_plans", [row]);
  return row;
}

describe("SessionPlanService", () => {
  it("creates a draft plan for an existing session", async () => {
    const db = new FakeSqlClient();
    seedSession(db);
    const service = new SessionPlanService(db);

    const plan = await service.create(CLUB, "user-1", {
      sessionId: "sess-1",
      objectives: "Improve buildup play",
    });

    assert.equal(plan.status, "draft");
    assert.ok(
      db
        .outboxEvents()
        .some((e) => e.event_type === "coach.session_plan.created"),
    );
  });

  it("rejects plans for unknown sessions", async () => {
    const db = new FakeSqlClient();
    const service = new SessionPlanService(db);

    await assert.rejects(
      () =>
        service.create(CLUB, "user-1", {
          sessionId: "missing-session",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code ===
          COACH_ERROR_CODES.SESSION_PLAN_SESSION_NOT_FOUND,
    );
  });

  it("rejects plans for cancelled sessions", async () => {
    const db = new FakeSqlClient();
    seedSession(db, { status: "cancelled" });
    const service = new SessionPlanService(db);

    await assert.rejects(
      () =>
        service.create(CLUB, "user-1", {
          sessionId: "sess-1",
        }),
      (error: unknown) => error instanceof HttpError,
    );
  });

  it("approves a draft plan and emits an approved event", async () => {
    const db = new FakeSqlClient();
    seedSession(db);
    seedPlan(db);
    const service = new SessionPlanService(db);

    const plan = await service.approve(CLUB, "user-1", "plan-1", "corr-1");

    assert.equal(plan.status, "approved");
    assert.ok(
      db
        .outboxEvents()
        .some((e) => e.event_type === "coach.session_plan.approved"),
    );
  });

  it("rejects approval of an already approved plan", async () => {
    const db = new FakeSqlClient();
    seedSession(db);
    seedPlan(db, { status: "approved" });
    const service = new SessionPlanService(db);

    await assert.rejects(
      () => service.approve(CLUB, "user-1", "plan-1"),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code ===
          COACH_ERROR_CODES.SESSION_PLAN_INVALID_STATUS,
    );
  });

  it("records a rejection event for a draft plan", async () => {
    const db = new FakeSqlClient();
    seedSession(db);
    seedPlan(db);
    const service = new SessionPlanService(db);

    const plan = await service.reject(CLUB, "user-1", "plan-1");

    assert.equal(plan.status, "draft");
    assert.ok(
      db
        .outboxEvents()
        .some((e) => e.event_type === "coach.session_plan.rejected"),
    );
  });

  it("blocks edits to approved plans", async () => {
    const db = new FakeSqlClient();
    seedSession(db);
    seedPlan(db, { status: "approved" });
    const service = new SessionPlanService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "plan-1", {
          objectives: "new objectives",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code ===
          COACH_ERROR_CODES.SESSION_PLAN_INVALID_STATUS,
    );
  });

  it("persists an ordered drill list referencing club drills", async () => {
    const db = new FakeSqlClient();
    seedSession(db);
    db.seed("coach_drills", [
      {
        id: "drill-1",
        club_id: CLUB,
        name: "Rondo",
        category: "possession",
        description: null,
        status: "active",
        created_at: "2026-02-01T00:00:00.000Z",
        updated_at: "2026-02-01T00:00:00.000Z",
      },
      {
        id: "drill-2",
        club_id: CLUB,
        name: "Finishing",
        category: "attack",
        description: null,
        status: "active",
        created_at: "2026-02-01T00:00:00.000Z",
        updated_at: "2026-02-01T00:00:00.000Z",
      },
    ]);
    const service = new SessionPlanService(db);

    const plan = await service.create(CLUB, "user-1", {
      sessionId: "sess-1",
      drills: [
        { drillId: "drill-1", order: 1, durationMinutes: 15 },
        {
          drillId: "drill-2",
          order: 2,
          durationMinutes: 20,
          groupId: "11111111-1111-1111-1111-111111111111",
          coachingNotes: "both feet",
        },
      ],
    });

    assert.equal(plan.status, "draft");
    const stored = db.tables.coach_session_plans[0]!;
    const drills = JSON.parse(String(stored.drills));
    assert.equal(drills.length, 2);
    assert.equal(drills[0].drillId, "drill-1");
    assert.equal(drills[1].order, 2);
  });

  it("rejects drills that are not in the club library", async () => {
    const db = new FakeSqlClient();
    seedSession(db);
    db.seed("coach_drills", [
      {
        id: "drill-1",
        club_id: CLUB,
        name: "Rondo",
        category: null,
        description: null,
        status: "retired",
        created_at: "2026-02-01T00:00:00.000Z",
        updated_at: "2026-02-01T00:00:00.000Z",
      },
    ]);
    const service = new SessionPlanService(db);

    await assert.rejects(
      () =>
        service.create(CLUB, "user-1", {
          sessionId: "sess-1",
          drills: [
            { drillId: "drill-1", order: 1 },
            {
              drillId: "99999999-9999-9999-9999-999999999999",
              order: 2,
            },
          ],
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === COACH_ERROR_CODES.VALIDATION_ERROR,
    );
    assert.equal(db.tables.coach_session_plans.length, 0);
  });
});
