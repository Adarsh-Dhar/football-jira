import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { HospitalityPackagesService } from "../../services/hospitality-packages.service.ts";
import { CEVENT_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedHospitalityPackages(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "hospitality_packages-1",
    club_id: CLUB,
    name: null,
    description: null,
    capacity: null,
    price: null,
    status: "draft",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("cevent_hospitality_packages", [row]);
  return row;
}

describe("HospitalityPackagesService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new HospitalityPackagesService(db);

    const record = await service.create(CLUB, "user-1", {
      name: "test-name",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "draft");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "cevent.hospitality_packages.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedHospitalityPackages(db);
    const service = new HospitalityPackagesService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new HospitalityPackagesService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedHospitalityPackages(db, { status: "closed" });
    const service = new HospitalityPackagesService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "hospitality_packages-1", {
          status: "draft",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === CEVENT_ERROR_CODES.HOSPITALITY_PACKAGES_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedHospitalityPackages(db, { status: "draft" });
    const service = new HospitalityPackagesService(db);

    const record = await service.update(CLUB, "user-1", "hospitality_packages-1", {
      status: "on_sale",
    });

    assert.equal(record.status, "on_sale");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "cevent.hospitality_packages.on_sale"),
    );
  });
});
