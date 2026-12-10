import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { ImageRightsConsentsService } from "../../services/image-rights-consents.service.ts";
import { PPR_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedImageRightsConsents(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "image_rights_consents-1",
    club_id: CLUB,
    player_id: null,
    scope: null,
    expires_on: null,
    status: "active",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("ppr_image_rights_consents", [row]);
  return row;
}

describe("ImageRightsConsentsService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new ImageRightsConsentsService(db);

    const record = await service.create(CLUB, "user-1", {
      playerId: "test-playerId",
      scope: "test-scope",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "active");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "ppr.image_rights_consents.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedImageRightsConsents(db);
    const service = new ImageRightsConsentsService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new ImageRightsConsentsService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedImageRightsConsents(db, { status: "expired" });
    const service = new ImageRightsConsentsService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "image_rights_consents-1", {
          status: "active",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === PPR_ERROR_CODES.IMAGE_RIGHTS_CONSENTS_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedImageRightsConsents(db, { status: "active" });
    const service = new ImageRightsConsentsService(db);

    const record = await service.update(CLUB, "user-1", "image_rights_consents-1", {
      status: "expired",
    });

    assert.equal(record.status, "expired");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "ppr.image_rights_consents.expired"),
    );
  });
});
