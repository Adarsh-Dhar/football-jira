import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { DietaryRequirementsService } from "../../services/dietary-requirements.service.ts";
import { NUTR_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedDietaryRequirements(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "dietary_requirements-1",
    club_id: CLUB,
    person_id: null,
    requirement_type: null,
    notes: null,
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("nutr_dietary_requirements", [row]);
  return row;
}

describe("DietaryRequirementsService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new DietaryRequirementsService(db);

    const record = await service.create(CLUB, "user-1", {
      personId: "test-personId",
      requirementType: "test-requirementType",
    });

    assert.equal(record.clubId, CLUB);

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "nutr.dietary_requirements.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedDietaryRequirements(db);
    const service = new DietaryRequirementsService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new DietaryRequirementsService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });
});
