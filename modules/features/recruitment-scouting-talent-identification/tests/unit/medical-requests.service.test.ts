import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { MedicalRequestsService } from "../../services/medical-requests.service.ts";
import { RECRUIT_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedMedicalRequests(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "medical_requests-1",
    club_id: CLUB,
    title: null,
    target_id: null,
    scheduled_at: null,
    status: "requested",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("recruit_medical_requests", [row]);
  return row;
}

describe("MedicalRequestsService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new MedicalRequestsService(db);

    const record = await service.create(CLUB, "user-1", {
      title: "test-title",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "requested");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "recruit.medical_requests.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedMedicalRequests(db);
    const service = new MedicalRequestsService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new MedicalRequestsService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedMedicalRequests(db, { status: "completed" });
    const service = new MedicalRequestsService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "medical_requests-1", {
          status: "requested",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === RECRUIT_ERROR_CODES.MEDICAL_REQUESTS_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedMedicalRequests(db, { status: "requested" });
    const service = new MedicalRequestsService(db);

    const record = await service.update(CLUB, "user-1", "medical_requests-1", {
      status: "scheduled",
    });

    assert.equal(record.status, "scheduled");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "recruit.medical_requests.scheduled"),
    );
  });
});
