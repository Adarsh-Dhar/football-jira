import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { SponsorObligationsService } from "../../services/sponsor-obligations.service.ts";
import { PPR_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedSponsorObligations(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "sponsor_obligations-1",
    club_id: CLUB,
    player_id: null,
    sponsor: null,
    obligation_type: null,
    due_on: null,
    status: "scheduled",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("ppr_sponsor_obligations", [row]);
  return row;
}

describe("SponsorObligationsService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new SponsorObligationsService(db);

    const record = await service.create(CLUB, "user-1", {
      playerId: "test-playerId",
      sponsor: "test-sponsor",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "scheduled");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "ppr.sponsor_obligations.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedSponsorObligations(db);
    const service = new SponsorObligationsService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new SponsorObligationsService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedSponsorObligations(db, { status: "completed" });
    const service = new SponsorObligationsService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "sponsor_obligations-1", {
          status: "scheduled",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === PPR_ERROR_CODES.SPONSOR_OBLIGATIONS_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedSponsorObligations(db, { status: "scheduled" });
    const service = new SponsorObligationsService(db);

    const record = await service.update(CLUB, "user-1", "sponsor_obligations-1", {
      status: "completed",
    });

    assert.equal(record.status, "completed");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "ppr.sponsor_obligations.completed"),
    );
  });
});
