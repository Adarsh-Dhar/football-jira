import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { IssuesService } from "../../services/issues.service.ts";
import { KIT_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedIssues(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "issues-1",
    club_id: CLUB,
    item_id: null,
    issued_to_id: null,
    issued_on: null,
    status: "issued",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("kit_issues", [row]);
  return row;
}

describe("IssuesService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new IssuesService(db);

    const record = await service.create(CLUB, "user-1", {
      itemId: "test-itemId",
      issuedToId: "test-issuedToId",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "issued");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "kit.issues.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedIssues(db);
    const service = new IssuesService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new IssuesService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedIssues(db, { status: "lost" });
    const service = new IssuesService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "issues-1", {
          status: "lost",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === KIT_ERROR_CODES.ISSUES_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedIssues(db, { status: "issued" });
    const service = new IssuesService(db);

    const record = await service.update(CLUB, "user-1", "issues-1", {
      status: "returned",
    });

    assert.equal(record.status, "returned");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "kit.issues.returned"),
    );
  });
});
