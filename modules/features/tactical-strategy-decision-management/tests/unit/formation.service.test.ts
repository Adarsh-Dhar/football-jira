import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { FormationService } from "../../services/formation.service.ts";
import { TACT_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedFormation(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "form-1",
    club_id: CLUB,
    name: "4-3-3",
    structure: "GK-DL-DC-DR-DM-CM-CM-AM-RW-LW",
    status: "active",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("tact_formations", [row]);
  return row;
}

describe("FormationService", () => {
  it("creates an active formation and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new FormationService(db);

    const formation = await service.create(CLUB, "user-1", {
      name: "4-3-3",
      structure: "GK-DL-DC-DR-DM-CM-CM-AM-RW-LW",
    });

    assert.equal(formation.status, "active");
    assert.equal(formation.clubId, CLUB);
    assert.equal(db.outboxEvents().length, 1);
    assert.equal(db.outboxEvents()[0]!.event_type, "tact.formation.created");
  });

  it("retires an active formation and emits a retired event", async () => {
    const db = new FakeSqlClient();
    seedFormation(db);
    const service = new FormationService(db);

    const updated = await service.update(CLUB, "user-1", "form-1", {
      status: "retired",
    });

    assert.equal(updated.status, "retired");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "tact.formation.retired"),
    );
  });

  it("reactivates a retired formation", async () => {
    const db = new FakeSqlClient();
    seedFormation(db, { status: "retired" });
    const service = new FormationService(db);

    const updated = await service.update(CLUB, "user-1", "form-1", {
      status: "active",
    });

    assert.equal(updated.status, "active");
    assert.ok(
      db
        .outboxEvents()
        .some((e) => e.event_type === "tact.formation.reactivated"),
    );
  });

  it("rejects unknown statuses", async () => {
    const db = new FakeSqlClient();
    seedFormation(db);
    const service = new FormationService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "form-1", {
          status: "archived",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        (error.code === TACT_ERROR_CODES.FORMATION_INVALID_STATUS ||
          error.code === TACT_ERROR_CODES.VALIDATION_ERROR),
    );
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new FormationService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === TACT_ERROR_CODES.FORMATION_NOT_FOUND,
    );
  });
});
