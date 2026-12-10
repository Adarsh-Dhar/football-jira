import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { CompetitionRegistrationsService } from "../../services/competition-registrations.service.ts";
import { COMP_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedCompetitionRegistrations(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "competition_registrations-1",
    club_id: CLUB,
    competition: null,
    season: null,
    deadline_on: null,
    status: "pending",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("comp_competition_registrations", [row]);
  return row;
}

describe("CompetitionRegistrationsService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new CompetitionRegistrationsService(db);

    const record = await service.create(CLUB, "user-1", {
      competition: "test-competition",
      season: "test-season",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "pending");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "comp.competition_registrations.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedCompetitionRegistrations(db);
    const service = new CompetitionRegistrationsService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new CompetitionRegistrationsService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedCompetitionRegistrations(db, { status: "rejected" });
    const service = new CompetitionRegistrationsService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "competition_registrations-1", {
          status: "pending",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === COMP_ERROR_CODES.COMPETITION_REGISTRATIONS_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedCompetitionRegistrations(db, { status: "pending" });
    const service = new CompetitionRegistrationsService(db);

    const record = await service.update(CLUB, "user-1", "competition_registrations-1", {
      status: "submitted",
    });

    assert.equal(record.status, "submitted");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "comp.competition_registrations.submitted"),
    );
  });
});
