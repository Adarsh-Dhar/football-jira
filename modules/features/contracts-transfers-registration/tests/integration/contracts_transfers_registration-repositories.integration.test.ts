import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  createPgDatabase,
  runWithClubContext,
  type PgDatabase,
} from "../../../../shared/database/index.ts";
import {
  CLUB_A,
  CLUB_B,
  SKIP_REASON,
  createTestDatabase,
  ensureSquadPlayer,
  hasTestDatabase,
  type TestDatabase,
} from "../../../../db/tests/helpers.ts";
import { AgentRepository } from "../../repositories/agent.repository.ts";
import { ContractRepository } from "../../repositories/contract.repository.ts";
import { LoanRepository } from "../../repositories/loan.repository.ts";
import { ObligationRepository } from "../../repositories/obligation.repository.ts";
import { RegistrationRepository } from "../../repositories/registration.repository.ts";
import { RenewalRepository } from "../../repositories/renewal.repository.ts";
import { TransferWindowRepository } from "../../repositories/transfer-window.repository.ts";
import { TransferRepository } from "../../repositories/transfer.repository.ts";
import { WorkPermitRepository } from "../../repositories/work-permit.repository.ts";

/**
 * Repository round-trip tests for contracts-transfers-registration: every domain
 * repository creates a row, reads it back by id and proves
 * tenant isolation (other clubs cannot see it). Skips unless
 * TEST_ADMIN_DATABASE_URL and DATABASE_URL are set.
 */
describe("contracts-transfers-registration repositories (real Postgres)", {
  skip: hasTestDatabase ? false : SKIP_REASON,
}, () => {
  let t: TestDatabase;
  let app: PgDatabase;

  const as = <T>(club: string, fn: () => Promise<T>) =>
    runWithClubContext(club, fn);

  before(async () => {
    t = await createTestDatabase("contracts-transfers-registrati-repos");
    app = createPgDatabase({
      url: t.appUrl,
      max: 4,
      ssl: false,
      connectionTimeoutMs: 5000,
      statementTimeoutMs: 15_000,
      idleInTransactionTimeoutMs: 15_000,
    });
    await ensureSquadPlayer(
      t,
      CLUB_A,
      "00000000-0000-4000-8000-5e039910d669",
    );
  });

  after(async () => {
    await app.close();
    await t.drop();
  });

  it("AgentRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new AgentRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      agency: "smoke",
      contact: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("ContractRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new ContractRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      playerId: '00000000-0000-4000-8000-5e039910d669',
      startsOn: "2025-06-01",
      expiresOn: "2025-06-01",
      documentKey: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("LoanRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new LoanRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      playerId: '00000000-0000-4000-8000-5e039910d669',
      otherClub: "smoke",
      startsOn: "2025-06-01",
      endsOn: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("ObligationRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new ObligationRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      contractId: '00000000-0000-4000-8000-676cb9fe019a',
      obligationType: "smoke",
      dueOn: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("RegistrationRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new RegistrationRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      playerId: '00000000-0000-4000-8000-5e039910d669',
      competition: "smoke",
      dueOn: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("RenewalRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new RenewalRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      contractId: '00000000-0000-4000-8000-676cb9fe019a',
      dueOn: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("TransferWindowRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new TransferWindowRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      opensOn: "2025-06-01",
      closesOn: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("TransferRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new TransferRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      playerId: '00000000-0000-4000-8000-5e039910d669',
      otherClub: "smoke",
      direction: "smoke",
      windowId: '00000000-0000-4000-8000-1ef6110d9a62',
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("WorkPermitRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new WorkPermitRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      playerId: '00000000-0000-4000-8000-5e039910d669',
      permitType: "smoke",
      expiresOn: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });
});
