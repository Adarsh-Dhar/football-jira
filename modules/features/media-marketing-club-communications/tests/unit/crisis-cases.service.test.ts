import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { CrisisCasesService } from "../../services/crisis-cases.service.ts";
import { MKTG_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedCrisisCases(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "crisis_cases-1",
    club_id: CLUB,
    title: null,
    severity: null,
    plan: null,
    owner_id: null,
    status: "open",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("mktg_crisis_cases", [row]);
  return row;
}

describe("CrisisCasesService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new CrisisCasesService(db);

    const record = await service.create(CLUB, "user-1", {
      title: "test-title",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "open");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "mktg.crisis_cases.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedCrisisCases(db);
    const service = new CrisisCasesService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new CrisisCasesService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("Resolve emits a closed event", async () => {
    const db = new FakeSqlClient();
    seedCrisisCases(db, { status: "open" });
    const service = new CrisisCasesService(db);

    const record = await service.resolve(CLUB, "user-1", "crisis_cases-1");

    assert.equal(record.status, "closed");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "mktg.crisis_cases.closed"),
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedCrisisCases(db, { status: "closed" });
    const service = new CrisisCasesService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "crisis_cases-1", {
          status: "open",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === MKTG_ERROR_CODES.CRISIS_CASES_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedCrisisCases(db, { status: "open" });
    const service = new CrisisCasesService(db);

    const record = await service.update(CLUB, "user-1", "crisis_cases-1", {
      status: "contained",
    });

    assert.equal(record.status, "contained");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "mktg.crisis_cases.contained"),
    );
  });
});
