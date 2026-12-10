import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { LoanService } from "../../services/loan.service.ts";
import { CTR_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedLoan(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "l-1",
    club_id: CLUB,
    title: "Season loan",
    player_id: null,
    other_club: null,
    starts_on: null,
    ends_on: null,
    status: "proposed",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("ctr_loans", [row]);
  return row;
}

describe("LoanService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new LoanService(db);

    const loan = await service.create(CLUB, "user-1", { title: "Season loan" });

    assert.equal(loan.clubId, CLUB);
    assert.equal(loan.status, "proposed");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "ctr.loan.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedLoan(db);
    const service = new LoanService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new LoanService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });


  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedLoan(db, { status: "ended" });
    const service = new LoanService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "l-1", {
          status: "active",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === CTR_ERROR_CODES.LOAN_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedLoan(db, { status: "proposed" });
    const service = new LoanService(db);

    const loan = await service.update(CLUB, "user-1", "l-1", {
      status: "active",
    });

    assert.equal(loan.status, "active");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "ctr.loan.activated"),
    );
  });
});
