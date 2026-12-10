import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { AvailabilityFeedService } from "../../services/availability-feed.service.ts";
import { MEDP_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

describe("AvailabilityFeedService", () => {
  it("records authorised availability and emits medp.availability.received", async () => {
    const db = new FakeSqlClient();
    const service = new AvailabilityFeedService(db);

    const entry = await service.create(CLUB, "user-1", {
      playerId: "player-1",
      availabilityStatus: "available",
      sourceRef: "med-platform:availability:123",
    });

    assert.equal(entry.status, "received");
    assert.ok(
      db
        .outboxEvents()
        .some((e) => e.event_type === "medp.availability.received"),
    );
  });

  it("applies received availability (consumed downstream)", async () => {
    const db = new FakeSqlClient();
    const service = new AvailabilityFeedService(db);

    const created = await service.create(CLUB, "user-1", {
      playerId: "player-1",
      availabilityStatus: "unavailable",
    });

    const applied = await service.update(CLUB, "user-1", created.id, {
      status: "applied",
    });
    assert.equal(applied.status, "applied");

    const eventTypes = db
      .outboxEvents()
      .map((e) => e.event_type);
    assert.ok(eventTypes.includes("medp.availability.applied"));
  });

  it("rejects transitions out of applied", async () => {
    const db = new FakeSqlClient();
    const service = new AvailabilityFeedService(db);

    const created = await service.create(CLUB, "user-1", {
      playerId: "player-1",
      availabilityStatus: "available",
    });
    await service.update(CLUB, "user-1", created.id, {
      status: "applied",
    });

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", created.id, {
          status: "received",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code ===
          MEDP_ERROR_CODES.AVAILABILITY_FEED_INVALID_TRANSITION,
    );
  });

  it("scopes reads by club", async () => {
    const db = new FakeSqlClient();
    const service = new AvailabilityFeedService(db);

    await service.create("club-1", "user-1", {
      playerId: "player-1",
      availabilityStatus: "available",
    });

    const own = await service.list("club-1", {});
    assert.equal(own.data.length, 1);

    const other = await service.list("club-2", {});
    assert.equal(other.data.length, 0);
  });
});
