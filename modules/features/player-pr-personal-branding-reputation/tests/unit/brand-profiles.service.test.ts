import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { BrandProfilesService } from "../../services/brand-profiles.service.ts";
import { PPR_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedBrandProfiles(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "brand_profiles-1",
    club_id: CLUB,
    player_id: null,
    positioning: null,
    strategy_ref: null,
    status: "draft",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("ppr_brand_profiles", [row]);
  return row;
}

describe("BrandProfilesService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new BrandProfilesService(db);

    const record = await service.create(CLUB, "user-1", {
      playerId: "test-playerId",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "draft");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "ppr.brand_profiles.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedBrandProfiles(db);
    const service = new BrandProfilesService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new BrandProfilesService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedBrandProfiles(db, { status: "active" });
    const service = new BrandProfilesService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "brand_profiles-1", {
          status: "active",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === PPR_ERROR_CODES.BRAND_PROFILES_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedBrandProfiles(db, { status: "draft" });
    const service = new BrandProfilesService(db);

    const record = await service.update(CLUB, "user-1", "brand_profiles-1", {
      status: "active",
    });

    assert.equal(record.status, "active");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "ppr.brand_profiles.active"),
    );
  });
});
