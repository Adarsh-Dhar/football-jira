import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { RoleAssignmentsService } from "../../services/role-assignments.service.ts";
import { GOV_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedRoleAssignments(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "role_assignments-1",
    club_id: CLUB,
    role_id: null,
    person_id: null,
    starts_on: null,
    ends_on: null,
    status: "active",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("gov_role_assignments", [row]);
  return row;
}

describe("RoleAssignmentsService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new RoleAssignmentsService(db);

    const record = await service.create(CLUB, "user-1", {
      roleId: "test-roleId",
      personId: "test-personId",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "active");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "gov.role_assignments.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedRoleAssignments(db);
    const service = new RoleAssignmentsService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new RoleAssignmentsService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedRoleAssignments(db, { status: "ended" });
    const service = new RoleAssignmentsService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "role_assignments-1", {
          status: "active",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === GOV_ERROR_CODES.ROLE_ASSIGNMENTS_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedRoleAssignments(db, { status: "active" });
    const service = new RoleAssignmentsService(db);

    const record = await service.update(CLUB, "user-1", "role_assignments-1", {
      status: "ended",
    });

    assert.equal(record.status, "ended");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "gov.role_assignments.ended"),
    );
  });
});
