import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { OrganisationUnitsService } from "../../services/organisation-units.service.ts";
import { GOV_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedOrganisationUnits(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "organisation_units-1",
    club_id: CLUB,
    name: null,
    unit_type: null,
    parent_id: null,
    status: "active",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("gov_organisation_units", [row]);
  return row;
}

describe("OrganisationUnitsService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new OrganisationUnitsService(db);

    const record = await service.create(CLUB, "user-1", {
      name: "test-name",
      unitType: "test-unitType",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "active");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "gov.organisation_units.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedOrganisationUnits(db);
    const service = new OrganisationUnitsService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new OrganisationUnitsService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedOrganisationUnits(db, { status: "archived" });
    const service = new OrganisationUnitsService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "organisation_units-1", {
          status: "active",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === GOV_ERROR_CODES.ORGANISATION_UNITS_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedOrganisationUnits(db, { status: "active" });
    const service = new OrganisationUnitsService(db);

    const record = await service.update(CLUB, "user-1", "organisation_units-1", {
      status: "archived",
    });

    assert.equal(record.status, "archived");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "gov.organisation_units.archived"),
    );
  });
});
