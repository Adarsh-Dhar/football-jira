import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { ContractService } from "../../services/contract.service.ts";
import { CTR_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedContract(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "c-1",
    club_id: CLUB,
    title: "Pro contract",
    player_id: null,
    starts_on: null,
    expires_on: null,
    document_key: null,
    status: "draft",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("ctr_contracts", [row]);
  return row;
}

describe("ContractService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new ContractService(db);

    const contract = await service.create(CLUB, "user-1", { title: "Pro contract" });

    assert.equal(contract.clubId, CLUB);
    assert.equal(contract.status, "draft");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "ctr.contract.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedContract(db);
    const service = new ContractService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new ContractService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("Approve emits a approved event", async () => {
    const db = new FakeSqlClient();
    seedContract(db, { status: "draft" });
    const service = new ContractService(db);

    const contract = await service.approve(CLUB, "user-1", "c-1");

    assert.equal(contract.status, "approved");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "ctr.contract.approved"),
    );
  });


  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedContract(db, { status: "expired" });
    const service = new ContractService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "c-1", {
          status: "active",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === CTR_ERROR_CODES.CONTRACT_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedContract(db, { status: "approved" });
    const service = new ContractService(db);

    const contract = await service.update(CLUB, "user-1", "c-1", {
      status: "active",
    });

    assert.equal(contract.status, "active");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "ctr.contract.activated"),
    );
  });

  it("rejects a draft contract with reason, event and approval resolution", async () => {
    const db = new FakeSqlClient();
    seedContract(db, { status: "draft" });
    db.seed("shared_approvals", [
      {
        id: "appr-1",
        club_id: CLUB,
        source_module: "contracts",
        source_ref: "contract:c-1",
        status: "pending",
        decision_notes: null,
      },
    ]);
    const service = new ContractService(db);

    const contract = await service.reject(
      CLUB,
      "user-1",
      "c-1",
      "Budget not approved",
    );

    assert.equal(contract.status, "rejected");
    const stored = db.tables.ctr_contracts[0]!;
    assert.equal(stored.rejection_reason, "Budget not approved");
    assert.ok(stored.rejected_at);
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "ctr.contract.rejected"),
    );
    const approval = db.tables.shared_approvals[0]!;
    assert.equal(approval.status, "rejected");
    assert.equal(approval.decision_notes, "Budget not approved");
  });

  it("requires a rejection reason", async () => {
    const db = new FakeSqlClient();
    seedContract(db, { status: "draft" });
    const service = new ContractService(db);

    await assert.rejects(
      () => service.reject(CLUB, "user-1", "c-1", "   "),
      (error: unknown) => error instanceof HttpError,
    );
    assert.equal(db.tables.ctr_contracts[0]!.status, "draft");
  });

  it("rejects rejection from an invalid state", async () => {
    const db = new FakeSqlClient();
    seedContract(db, { status: "active" });
    const service = new ContractService(db);

    await assert.rejects(
      () => service.reject(CLUB, "user-1", "c-1", "No longer needed"),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === CTR_ERROR_CODES.CONTRACT_INVALID_TRANSITION,
    );
    assert.equal(db.tables.ctr_contracts[0]!.status, "active");
  });
});
