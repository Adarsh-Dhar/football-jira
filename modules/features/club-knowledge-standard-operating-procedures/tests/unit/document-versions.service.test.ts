import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { DocumentVersionsService } from "../../services/document-versions.service.ts";
import { SOP_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedDocumentVersions(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "document_versions-1",
    club_id: CLUB,
    document_id: null,
    version_label: null,
    content_ref: null,
    change_note: null,
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("sop_document_versions", [row]);
  return row;
}

describe("DocumentVersionsService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new DocumentVersionsService(db);

    const record = await service.create(CLUB, "user-1", {
      documentId: "test-documentId",
      versionLabel: "test-versionLabel",
    });

    assert.equal(record.clubId, CLUB);

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "sop.document_versions.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedDocumentVersions(db);
    const service = new DocumentVersionsService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new DocumentVersionsService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });
});
