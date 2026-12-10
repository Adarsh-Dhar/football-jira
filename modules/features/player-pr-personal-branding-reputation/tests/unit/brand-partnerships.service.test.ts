import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { BrandPartnershipsService } from "../../services/brand-partnerships.service.ts";
import { PPR_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedBrandPartnerships(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "brand_partnerships-1",
    club_id: CLUB,
    player_id: null,
    partner: null,
    starts_on: null,
    ends_on: null,
    status: "proposed",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("ppr_brand_partnerships", [row]);
  return row;
}

describe("BrandPartnershipsService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new BrandPartnershipsService(db);

    const record = await service.create(CLUB, "user-1", {
      playerId: "test-playerId",
      partner: "test-partner",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "proposed");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "ppr.brand_partnerships.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedBrandPartnerships(db);
    const service = new BrandPartnershipsService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new BrandPartnershipsService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedBrandPartnerships(db, { status: "ended" });
    const service = new BrandPartnershipsService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "brand_partnerships-1", {
          status: "proposed",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === PPR_ERROR_CODES.BRAND_PARTNERSHIPS_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedBrandPartnerships(db, { status: "proposed" });
    const service = new BrandPartnershipsService(db);

    const record = await service.update(CLUB, "user-1", "brand_partnerships-1", {
      status: "active",
    });

    assert.equal(record.status, "active");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "ppr.brand_partnerships.active"),
    );
  });
});
