import { describe, it } from "node:test";
import assert from "node:assert/strict";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { ContractService } from "../../services/contract.service.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";
const ACTOR = "staff-1";

function seedPlayer(db: FakeSqlClient, id = "p-1") {
  db.seed("academy_players", [
    {
      id,
      club_id: CLUB,
      first_name: "Amy",
      last_name: "Able",
      date_of_birth: "2014-05-01",
      gender: "female",
      status: "active",
      created_at: "2026-01-01T00:00:00Z",
      updated_at: "2026-01-01T00:00:00Z",
    },
  ]);
}

function seedContract(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "c-1",
    club_id: CLUB,
    player_id: "p-1",
    guardian_id: null,
    registration_id: null,
    contract_type: "player_contract",
    title: "Academy contract",
    terms: null,
    status: "draft",
    start_date: "2026-07-01",
    end_date: "2027-06-30",
    approval_notes: null,
    document_id: null,
    signature_provider: null,
    signature_envelope_id: null,
    signed_at: null,
    renewals: 0,
    created_by: ACTOR,
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
    ...overrides,
  };
  db.seed("contracts", [row]);
  return row;
}

describe("ContractService", () => {
  it("creates a draft agreement and writes an outbox event", async () => {
    const db = new FakeSqlClient();
    seedPlayer(db);
    const service = new ContractService(db);

    const agreement = await service.create(CLUB, ACTOR, {
      playerId: "p-1",
      type: "player_contract",
      title: "U14 terms",
      startDate: "2026-07-01",
      endDate: "2027-06-30",
    });

    assert.equal(agreement.status, "draft");
    assert.equal(agreement.type, "player_contract");
    assert.equal(db.outboxEvents().length, 1);
  });

  it("rejects unknown agreement types and inverted dates", async () => {
    const db = new FakeSqlClient();
    const service = new ContractService(db);

    await assert.rejects(
      service.create(CLUB, ACTOR, {
        type: "not_a_type",
        title: "x",
      }),
      (e: unknown) => e instanceof HttpError && e.status === 400,
    );

    await assert.rejects(
      service.create(CLUB, ACTOR, {
        type: "player_contract",
        title: "x",
        startDate: "2027-01-01",
        endDate: "2026-01-01",
      }),
      (e: unknown) => e instanceof HttpError && e.status === 400,
    );
  });

  it("404s when the player does not exist", async () => {
    const db = new FakeSqlClient();
    const service = new ContractService(db);

    await assert.rejects(
      service.create(CLUB, ACTOR, {
        playerId: "missing",
        type: "player_contract",
        title: "x",
      }),
      (e: unknown) => e instanceof HttpError && e.status === 404,
    );
  });

  it("walks the approval state machine to signed", async () => {
    const db = new FakeSqlClient();
    seedContract(db);
    const service = new ContractService(db);

    const pending = await service.submitForApproval(
      CLUB,
      ACTOR,
      "c-1",
    );
    assert.equal(pending.status, "pending_approval");

    const approved = await service.approve(CLUB, ACTOR, "c-1", {
      decision: "approved",
      notes: "looks good",
    });
    assert.equal(approved.status, "approved");
    assert.equal(approved.approvalNotes, "looks good");

    const sent = await service.sendForSignature(CLUB, ACTOR, "c-1", {
      signerName: "Amy Able",
      signerEmail: "amy@example.com",
    });
    assert.equal(sent.status, "sent_for_signature");
    assert.equal(sent.signatureProvider, "local");
    assert.ok(sent.signatureEnvelopeId);

    const signed = await service.markSigned(CLUB, ACTOR, "c-1");
    assert.equal(signed.status, "signed");
    assert.ok(signed.signedAt);
  });

  it("rejects invalid transitions at every step", async () => {
    const db = new FakeSqlClient();
    seedContract(db); // draft
    const service = new ContractService(db);

    // approve requires pending_approval
    await assert.rejects(
      service.approve(CLUB, ACTOR, "c-1", { decision: "approved" }),
      (e: unknown) => e instanceof HttpError && e.status === 400,
    );

    // sign requires sent_for_signature or approved
    await assert.rejects(
      service.markSigned(CLUB, ACTOR, "c-1"),
      (e: unknown) => e instanceof HttpError && e.status === 400,
    );

    // sendForSignature requires approved
    await assert.rejects(
      service.sendForSignature(CLUB, ACTOR, "c-1", {
        signerName: "x",
        signerEmail: "x@x.com",
      }),
      (e: unknown) => e instanceof HttpError && e.status === 400,
    );

    // submit again from draft is allowed, then a second submit is not
    await service.submitForApproval(CLUB, ACTOR, "c-1");
    await assert.rejects(
      service.submitForApproval(CLUB, ACTOR, "c-1"),
      (e: unknown) => e instanceof HttpError && e.status === 400,
    );
  });

  it("supports reject then resubmit", async () => {
    const db = new FakeSqlClient();
    seedContract(db, { status: "pending_approval" });
    const service = new ContractService(db);

    const rejected = await service.reject(CLUB, ACTOR, "c-1", {
      decision: "rejected",
      notes: "terms unclear",
    });
    assert.equal(rejected.status, "rejected");

    const resubmitted = await service.submitForApproval(
      CLUB,
      ACTOR,
      "c-1",
    );
    assert.equal(resubmitted.status, "pending_approval");
  });

  it("renews a signed agreement and counts renewals", async () => {
    const db = new FakeSqlClient();
    seedContract(db, {
      status: "signed",
      signed_at: "2026-01-01T00:00:00Z",
      renewals: 1,
    });
    const service = new ContractService(db);

    const renewed = await service.recordRenewal(CLUB, ACTOR, "c-1");
    assert.equal(renewed.status, "active");
    assert.equal(renewed.renewals, 2);
    assert.ok(renewed.endDate > "2027-06-30");
  });

  it("refuses to renew a draft agreement", async () => {
    const db = new FakeSqlClient();
    seedContract(db);
    const service = new ContractService(db);

    await assert.rejects(
      service.recordRenewal(CLUB, ACTOR, "c-1"),
      (e: unknown) => e instanceof HttpError && e.status === 400,
    );
  });

  it("terminates signed agreements only", async () => {
    const db = new FakeSqlClient();
    seedContract(db, { status: "signed" });
    const service = new ContractService(db);

    const terminated = await service.terminate(CLUB, ACTOR, "c-1", {
      reason: "player transferred",
    });
    assert.equal(terminated.status, "terminated");
  });

  it("404s on unknown agreements", async () => {
    const db = new FakeSqlClient();
    const service = new ContractService(db);

    await assert.rejects(
      service.submitForApproval(CLUB, ACTOR, "nope"),
      (e: unknown) => e instanceof HttpError && e.status === 404,
    );
  });
});
