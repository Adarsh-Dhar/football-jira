import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { EligibilityChecksService } from "../../services/eligibility-checks.service.ts";
import { COMP_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedEligibilityChecks(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "eligibility_checks-1",
    club_id: CLUB,
    fixture_id: null,
    player_id: null,
    result: null,
    status: "pending",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("comp_eligibility_checks", [row]);
  return row;
}

describe("EligibilityChecksService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new EligibilityChecksService(db);

    const record = await service.create(CLUB, "user-1", {
      fixtureId: "test-fixtureId",
      playerId: "test-playerId",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "pending");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "comp.eligibility_checks.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedEligibilityChecks(db);
    const service = new EligibilityChecksService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new EligibilityChecksService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedEligibilityChecks(db, { status: "ineligible" });
    const service = new EligibilityChecksService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "eligibility_checks-1", {
          status: "ineligible",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === COMP_ERROR_CODES.ELIGIBILITY_CHECKS_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedEligibilityChecks(db, { status: "pending" });
    const service = new EligibilityChecksService(db);

    const record = await service.update(CLUB, "user-1", "eligibility_checks-1", {
      status: "eligible",
    });

    assert.equal(record.status, "eligible");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "comp.eligibility_checks.eligible"),
    );
  });
});
