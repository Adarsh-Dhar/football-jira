import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { InvestigationsService } from "../../services/investigations.service.ts";
import { ETHICS_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedInvestigations(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "investigations-1",
    club_id: CLUB,
    title: null,
    case_ref: null,
    lead_id: null,
    status: "open",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("ethics_investigations", [row]);
  return row;
}

describe("InvestigationsService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new InvestigationsService(db);

    const record = await service.create(CLUB, "user-1", {
      title: "test-title",
      caseRef: "test-caseRef",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "open");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "ethics.investigations.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedInvestigations(db);
    const service = new InvestigationsService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new InvestigationsService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedInvestigations(db, { status: "closed" });
    const service = new InvestigationsService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "investigations-1", {
          status: "open",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === ETHICS_ERROR_CODES.INVESTIGATIONS_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedInvestigations(db, { status: "open" });
    const service = new InvestigationsService(db);

    const record = await service.update(CLUB, "user-1", "investigations-1", {
      status: "in_progress",
    });

    assert.equal(record.status, "in_progress");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "ethics.investigations.in_progress"),
    );
  });
});
