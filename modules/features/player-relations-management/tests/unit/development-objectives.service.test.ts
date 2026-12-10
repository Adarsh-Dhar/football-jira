import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { DevelopmentObjectivesService } from "../../services/development-objectives.service.ts";
import { REL_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedDevelopmentObjectives(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "development_objectives-1",
    club_id: CLUB,
    player_id: null,
    objective: null,
    review_on: null,
    status: "active",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("rel_development_objectives", [row]);
  return row;
}

describe("DevelopmentObjectivesService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new DevelopmentObjectivesService(db);

    const record = await service.create(CLUB, "user-1", {
      playerId: "test-playerId",
      objective: "test-objective",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "active");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "rel.development_objectives.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedDevelopmentObjectives(db);
    const service = new DevelopmentObjectivesService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new DevelopmentObjectivesService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedDevelopmentObjectives(db, { status: "dropped" });
    const service = new DevelopmentObjectivesService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "development_objectives-1", {
          status: "dropped",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === REL_ERROR_CODES.DEVELOPMENT_OBJECTIVES_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedDevelopmentObjectives(db, { status: "active" });
    const service = new DevelopmentObjectivesService(db);

    const record = await service.update(CLUB, "user-1", "development_objectives-1", {
      status: "achieved",
    });

    assert.equal(record.status, "achieved");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "rel.development_objectives.achieved"),
    );
  });
});
