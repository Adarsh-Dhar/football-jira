import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { SuggestionsService } from "../../services/suggestions.service.ts";
import { AIOPS_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedSuggestions(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "suggestions-1",
    club_id: CLUB,
    title: null,
    agent_id: null,
    rationale: null,
    decided_by_id: null,
    decided_at: null,
    status: "proposed",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("aiops_suggestions", [row]);
  return row;
}

describe("SuggestionsService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new SuggestionsService(db);

    const record = await service.create(CLUB, "user-1", {
      title: "test-title",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "proposed");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "aiops.suggestions.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedSuggestions(db);
    const service = new SuggestionsService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new SuggestionsService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("Accept emits a rejected event", async () => {
    const db = new FakeSqlClient();
    seedSuggestions(db, { status: "proposed" });
    const service = new SuggestionsService(db);

    const record = await service.accept(CLUB, "user-1", "suggestions-1");

    assert.equal(record.status, "rejected");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "aiops.suggestions.rejected"),
    );
  });

  it("Reject emits a rejected event", async () => {
    const db = new FakeSqlClient();
    seedSuggestions(db, { status: "proposed" });
    const service = new SuggestionsService(db);

    const record = await service.reject(CLUB, "user-1", "suggestions-1");

    assert.equal(record.status, "rejected");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "aiops.suggestions.rejected"),
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedSuggestions(db, { status: "rejected" });
    const service = new SuggestionsService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "suggestions-1", {
          status: "proposed",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === AIOPS_ERROR_CODES.SUGGESTIONS_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedSuggestions(db, { status: "proposed" });
    const service = new SuggestionsService(db);

    const record = await service.update(CLUB, "user-1", "suggestions-1", {
      status: "accepted",
    });

    assert.equal(record.status, "accepted");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "aiops.suggestions.accepted"),
    );
  });
});
