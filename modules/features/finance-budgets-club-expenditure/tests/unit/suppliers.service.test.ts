import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { SuppliersService } from "../../services/suppliers.service.ts";
import { FIN_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedSuppliers(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "suppliers-1",
    club_id: CLUB,
    name: null,
    category: null,
    contact_name: null,
    contact_email: null,
    status: "active",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("fin_suppliers", [row]);
  return row;
}

describe("SuppliersService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new SuppliersService(db);

    const record = await service.create(CLUB, "user-1", {
      name: "test-name",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "active");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "fin.suppliers.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedSuppliers(db);
    const service = new SuppliersService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new SuppliersService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedSuppliers(db, { status: "inactive" });
    const service = new SuppliersService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "suppliers-1", {
          status: "inactive",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === FIN_ERROR_CODES.SUPPLIERS_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedSuppliers(db, { status: "active" });
    const service = new SuppliersService(db);

    const record = await service.update(CLUB, "user-1", "suppliers-1", {
      status: "inactive",
    });

    assert.equal(record.status, "inactive");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "fin.suppliers.inactive"),
    );
  });
});
