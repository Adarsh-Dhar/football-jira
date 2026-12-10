import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { RaciAssignmentsService } from "../../services/raci-assignments.service.ts";
import { GOV_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedRaciAssignments(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "raci_assignments-1",
    club_id: CLUB,
    subject: null,
    role_id: null,
    raci_type: null,
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("gov_raci_assignments", [row]);
  return row;
}

describe("RaciAssignmentsService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new RaciAssignmentsService(db);

    const record = await service.create(CLUB, "user-1", {
      subject: "test-subject",
      roleId: "test-roleId",
      raciType: "test-raciType",
    });

    assert.equal(record.clubId, CLUB);

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "gov.raci_assignments.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedRaciAssignments(db);
    const service = new RaciAssignmentsService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new RaciAssignmentsService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });
});
