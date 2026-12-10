import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { TrainingGroupService } from "../../services/training-group.service.ts";
import { COACH_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedGroup(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "grp-1",
    club_id: CLUB,
    name: "U14s Squad A",
    coach_id: "coach-1",
    description: null,
    status: "active",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("coach_training_groups", [row]);
  return row;
}

describe("TrainingGroupService", () => {
  it("creates an active group and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new TrainingGroupService(db);

    const group = await service.create(CLUB, "user-1", {
      name: "U14s Squad A",
      coachId: "coach-1",
    });

    assert.equal(group.status, "active");
    assert.ok(
      db
        .outboxEvents()
        .some((e) => e.event_type === "coach.training_group.created"),
    );
  });

  it("archives an active group and emits an archived event", async () => {
    const db = new FakeSqlClient();
    seedGroup(db);
    const service = new TrainingGroupService(db);

    const updated = await service.update(CLUB, "user-1", "grp-1", {
      status: "archived",
    });

    assert.equal(updated.status, "archived");
    assert.ok(
      db
        .outboxEvents()
        .some((e) => e.event_type === "coach.training_group.archived"),
    );
  });

  it("reactivates an archived group", async () => {
    const db = new FakeSqlClient();
    seedGroup(db, { status: "archived" });
    const service = new TrainingGroupService(db);

    const updated = await service.update(CLUB, "user-1", "grp-1", {
      status: "active",
    });

    assert.equal(updated.status, "active");
    assert.ok(
      db
        .outboxEvents()
        .some((e) => e.event_type === "coach.training_group.reactivated"),
    );
  });

  it("scopes lookups by club", async () => {
    const db = new FakeSqlClient();
    seedGroup(db);
    const service = new TrainingGroupService(db);

    await assert.rejects(
      () => service.get("other-club", "grp-1"),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === COACH_ERROR_CODES.TRAINING_GROUP_NOT_FOUND,
    );
  });
});
