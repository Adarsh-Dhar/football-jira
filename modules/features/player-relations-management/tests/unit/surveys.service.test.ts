import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { SurveysService } from "../../services/surveys.service.ts";
import { REL_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedSurveys(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "surveys-1",
    club_id: CLUB,
    title: null,
    opens_on: null,
    closes_on: null,
    status: "draft",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("rel_surveys", [row]);
  return row;
}

describe("SurveysService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new SurveysService(db);

    const record = await service.create(CLUB, "user-1", {
      title: "test-title",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "draft");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "rel.surveys.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedSurveys(db);
    const service = new SurveysService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new SurveysService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedSurveys(db, { status: "closed" });
    const service = new SurveysService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "surveys-1", {
          status: "draft",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === REL_ERROR_CODES.SURVEYS_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedSurveys(db, { status: "draft" });
    const service = new SurveysService(db);

    const record = await service.update(CLUB, "user-1", "surveys-1", {
      status: "open",
    });

    assert.equal(record.status, "open");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "rel.surveys.open"),
    );
  });
});
