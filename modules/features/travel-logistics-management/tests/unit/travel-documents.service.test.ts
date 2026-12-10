import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { TravelDocumentsService } from "../../services/travel-documents.service.ts";
import { LOGI_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedTravelDocuments(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "travel_documents-1",
    club_id: CLUB,
    trip_id: null,
    person_id: null,
    doc_type: null,
    expires_on: null,
    status: "pending",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("logi_travel_documents", [row]);
  return row;
}

describe("TravelDocumentsService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new TravelDocumentsService(db);

    const record = await service.create(CLUB, "user-1", {
      tripId: "test-tripId",
      personId: "test-personId",
      docType: "test-docType",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "pending");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "logi.travel_documents.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedTravelDocuments(db);
    const service = new TravelDocumentsService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new TravelDocumentsService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedTravelDocuments(db, { status: "missing" });
    const service = new TravelDocumentsService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "travel_documents-1", {
          status: "missing",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === LOGI_ERROR_CODES.TRAVEL_DOCUMENTS_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedTravelDocuments(db, { status: "pending" });
    const service = new TravelDocumentsService(db);

    const record = await service.update(CLUB, "user-1", "travel_documents-1", {
      status: "verified",
    });

    assert.equal(record.status, "verified");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "logi.travel_documents.verified"),
    );
  });
});
