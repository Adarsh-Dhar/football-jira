import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { MatchDocumentsService } from "../../services/match-documents.service.ts";
import { COMP_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedMatchDocuments(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "match_documents-1",
    club_id: CLUB,
    fixture_id: null,
    doc_type: null,
    file_ref: null,
    status: "draft",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("comp_match_documents", [row]);
  return row;
}

describe("MatchDocumentsService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new MatchDocumentsService(db);

    const record = await service.create(CLUB, "user-1", {
      docType: "test-docType",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "draft");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "comp.match_documents.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedMatchDocuments(db);
    const service = new MatchDocumentsService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new MatchDocumentsService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedMatchDocuments(db, { status: "submitted" });
    const service = new MatchDocumentsService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "match_documents-1", {
          status: "submitted",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === COMP_ERROR_CODES.MATCH_DOCUMENTS_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedMatchDocuments(db, { status: "draft" });
    const service = new MatchDocumentsService(db);

    const record = await service.update(CLUB, "user-1", "match_documents-1", {
      status: "submitted",
    });

    assert.equal(record.status, "submitted");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "comp.match_documents.submitted"),
    );
  });
});
