import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { DeclarationsService } from "../../services/declarations.service.ts";
import { ETHICS_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedDeclarations(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "declarations-1",
    club_id: CLUB,
    declarant_id: null,
    declaration_type: null,
    description: null,
    status: "submitted",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("ethics_declarations", [row]);
  return row;
}

describe("DeclarationsService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new DeclarationsService(db);

    const record = await service.create(CLUB, "user-1", {
      declarantId: "test-declarantId",
      declarationType: "test-declarationType",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "submitted");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "ethics.declarations.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedDeclarations(db);
    const service = new DeclarationsService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new DeclarationsService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedDeclarations(db, { status: "escalated" });
    const service = new DeclarationsService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "declarations-1", {
          status: "escalated",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === ETHICS_ERROR_CODES.DECLARATIONS_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedDeclarations(db, { status: "submitted" });
    const service = new DeclarationsService(db);

    const record = await service.update(CLUB, "user-1", "declarations-1", {
      status: "under_review",
    });

    assert.equal(record.status, "under_review");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "ethics.declarations.under_review"),
    );
  });
});
