import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { ContractDiscussionsService } from "../../services/contract-discussions.service.ts";
import { REL_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedContractDiscussions(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "contract_discussions-1",
    club_id: CLUB,
    player_id: null,
    scheduled_at: null,
    status: "planned",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("rel_contract_discussions", [row]);
  return row;
}

describe("ContractDiscussionsService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new ContractDiscussionsService(db);

    const record = await service.create(CLUB, "user-1", {
      playerId: "test-playerId",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "planned");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "rel.contract_discussions.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedContractDiscussions(db);
    const service = new ContractDiscussionsService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new ContractDiscussionsService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedContractDiscussions(db, { status: "cancelled" });
    const service = new ContractDiscussionsService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "contract_discussions-1", {
          status: "planned",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === REL_ERROR_CODES.CONTRACT_DISCUSSIONS_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedContractDiscussions(db, { status: "planned" });
    const service = new ContractDiscussionsService(db);

    const record = await service.update(CLUB, "user-1", "contract_discussions-1", {
      status: "held",
    });

    assert.equal(record.status, "held");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "rel.contract_discussions.held"),
    );
  });
});
