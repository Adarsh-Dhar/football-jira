import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { AssetLibraryService } from "../../services/asset-library.service.ts";
import { PPR_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedAssetLibrary(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "asset_library-1",
    club_id: CLUB,
    player_id: null,
    asset_type: null,
    file_ref: null,
    consent_ref: null,
    status: "pending_consent",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("ppr_asset_library", [row]);
  return row;
}

describe("AssetLibraryService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new AssetLibraryService(db);

    const record = await service.create(CLUB, "user-1", {
      assetType: "test-assetType",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "pending_consent");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "ppr.asset_library.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedAssetLibrary(db);
    const service = new AssetLibraryService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new AssetLibraryService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedAssetLibrary(db, { status: "retired" });
    const service = new AssetLibraryService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "asset_library-1", {
          status: "retired",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === PPR_ERROR_CODES.ASSET_LIBRARY_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedAssetLibrary(db, { status: "pending_consent" });
    const service = new AssetLibraryService(db);

    const record = await service.update(CLUB, "user-1", "asset_library-1", {
      status: "approved",
    });

    assert.equal(record.status, "approved");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "ppr.asset_library.approved"),
    );
  });
});
