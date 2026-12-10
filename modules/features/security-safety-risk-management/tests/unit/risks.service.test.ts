import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { RisksService } from "../../services/risks.service.ts";
import { SEC_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedRisks(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "risks-1",
    club_id: CLUB,
    title: null,
    owner_id: null,
    likelihood: null,
    impact: null,
    mitigation: null,
    status: "open",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("sec_risks", [row]);
  return row;
}

describe("RisksService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new RisksService(db);

    const record = await service.create(CLUB, "user-1", {
      title: "test-title",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "open");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "sec.risks.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedRisks(db);
    const service = new RisksService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new RisksService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedRisks(db, { status: "closed" });
    const service = new RisksService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "risks-1", {
          status: "open",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === SEC_ERROR_CODES.RISKS_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedRisks(db, { status: "open" });
    const service = new RisksService(db);

    const record = await service.update(CLUB, "user-1", "risks-1", {
      status: "mitigated",
    });

    assert.equal(record.status, "mitigated");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "sec.risks.mitigated"),
    );
  });
});
