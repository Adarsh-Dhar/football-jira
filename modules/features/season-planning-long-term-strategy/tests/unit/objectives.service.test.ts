import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { ObjectivesService } from "../../services/objectives.service.ts";
import { SEASON_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedObjectives(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "objectives-1",
    club_id: CLUB,
    title: null,
    season_id: null,
    department_id: null,
    owner_id: null,
    status: "draft",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("season_objectives", [row]);
  return row;
}

describe("ObjectivesService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new ObjectivesService(db);

    const record = await service.create(CLUB, "user-1", {
      title: "test-title",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "draft");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "season.objectives.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedObjectives(db);
    const service = new ObjectivesService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new ObjectivesService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("Approve emits a approved event", async () => {
    const db = new FakeSqlClient();
    seedObjectives(db, { status: "draft" });
    const service = new ObjectivesService(db);

    const record = await service.approve(CLUB, "user-1", "objectives-1");

    assert.equal(record.status, "approved");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "season.objectives.approved"),
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedObjectives(db, { status: "missed" });
    const service = new ObjectivesService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "objectives-1", {
          status: "missed",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === SEASON_ERROR_CODES.OBJECTIVES_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedObjectives(db, { status: "draft" });
    const service = new ObjectivesService(db);

    const record = await service.update(CLUB, "user-1", "objectives-1", {
      status: "approved",
    });

    assert.equal(record.status, "approved");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "season.objectives.approved"),
    );
  });
});
