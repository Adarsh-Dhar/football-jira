import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { DevelopmentObjectiveService } from "../../services/development-objective.service.ts";
import { COACH_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedObjective(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "obj-1",
    club_id: CLUB,
    player_id: "player-1",
    objective: "Improve first touch under pressure",
    review_on: "2026-04-01",
    status: "active",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("coach_development_objectives", [row]);
  return row;
}

describe("DevelopmentObjectiveService", () => {
  it("creates an active objective and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new DevelopmentObjectiveService(db);

    const objective = await service.create(CLUB, "user-1", {
      playerId: "player-1",
      objective: "Improve first touch under pressure",
      reviewOn: "2026-04-01",
    });

    assert.equal(objective.status, "active");
    assert.equal(objective.reviewOn, "2026-04-01");
    assert.ok(
      db
        .outboxEvents()
        .some((e) => e.event_type === "coach.development_objective.created"),
    );
  });

  it("rejects invalid review dates", async () => {
    const db = new FakeSqlClient();
    const service = new DevelopmentObjectiveService(db);

    await assert.rejects(
      () =>
        service.create(CLUB, "user-1", {
          playerId: "player-1",
          objective: "Get faster",
          reviewOn: "not-a-date",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code ===
          COACH_ERROR_CODES.DEVELOPMENT_OBJECTIVE_INVALID_DATE,
    );
  });

  it("marks an objective achieved and emits an achieved event", async () => {
    const db = new FakeSqlClient();
    seedObjective(db);
    const service = new DevelopmentObjectiveService(db);

    const updated = await service.update(CLUB, "user-1", "obj-1", {
      status: "achieved",
    });

    assert.equal(updated.status, "achieved");
    assert.ok(
      db
        .outboxEvents()
        .some((e) => e.event_type === "coach.development_objective.achieved"),
    );
  });

  it("drops an objective and emits a dropped event", async () => {
    const db = new FakeSqlClient();
    seedObjective(db);
    const service = new DevelopmentObjectiveService(db);

    const updated = await service.update(CLUB, "user-1", "obj-1", {
      status: "dropped",
    });

    assert.equal(updated.status, "dropped");
    assert.ok(
      db
        .outboxEvents()
        .some((e) => e.event_type === "coach.development_objective.dropped"),
    );
  });

  it("rejects reopening a closed objective", async () => {
    const db = new FakeSqlClient();
    seedObjective(db, { status: "achieved" });
    const service = new DevelopmentObjectiveService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "obj-1", {
          status: "active",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code ===
          COACH_ERROR_CODES.DEVELOPMENT_OBJECTIVE_INVALID_STATUS,
    );
  });

  it("scopes lookups by club", async () => {
    const db = new FakeSqlClient();
    seedObjective(db);
    const service = new DevelopmentObjectiveService(db);

    await assert.rejects(
      () => service.get("other-club", "obj-1"),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code ===
          COACH_ERROR_CODES.DEVELOPMENT_OBJECTIVE_NOT_FOUND,
    );
  });
});
