import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { RenewalService } from "../../services/renewal.service.ts";
import { CTR_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedRenewal(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "r-1",
    club_id: CLUB,
    title: "Contract renewal",
    contract_id: null,
    due_on: null,
    status: "open",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("ctr_renewals", [row]);
  return row;
}

describe("RenewalService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new RenewalService(db);

    const renewal = await service.create(CLUB, "user-1", { title: "Contract renewal" });

    assert.equal(renewal.clubId, CLUB);
    assert.equal(renewal.status, "open");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "ctr.renewal.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedRenewal(db);
    const service = new RenewalService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new RenewalService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });


  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedRenewal(db, { status: "declined" });
    const service = new RenewalService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "r-1", {
          status: "agreed",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === CTR_ERROR_CODES.RENEWAL_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedRenewal(db, { status: "open" });
    const service = new RenewalService(db);

    const renewal = await service.update(CLUB, "user-1", "r-1", {
      status: "agreed",
    });

    assert.equal(renewal.status, "agreed");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "ctr.renewal.agreed"),
    );
  });
});
