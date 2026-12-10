import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { RolesService } from "../../services/roles.service.ts";
import { GOV_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedRoles(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "roles-1",
    club_id: CLUB,
    title: null,
    unit_id: null,
    responsibilities: null,
    status: "active",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("gov_roles", [row]);
  return row;
}

describe("RolesService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new RolesService(db);

    const record = await service.create(CLUB, "user-1", {
      title: "test-title",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "active");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "gov.roles.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedRoles(db);
    const service = new RolesService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new RolesService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedRoles(db, { status: "retired" });
    const service = new RolesService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "roles-1", {
          status: "retired",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === GOV_ERROR_CODES.ROLES_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedRoles(db, { status: "active" });
    const service = new RolesService(db);

    const record = await service.update(CLUB, "user-1", "roles-1", {
      status: "retired",
    });

    assert.equal(record.status, "retired");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "gov.roles.retired"),
    );
  });
});
