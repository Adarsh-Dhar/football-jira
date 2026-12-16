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
import { ContractService } from "../../services/contract.service.ts";

/**
 * Approval workflow tests against real Postgres: creating a contract
 * raises a shared approval, and approving the contract through the
 * dedicated domain endpoint resolves that shared approval so the
 * approvals inbox never shows a stale pending request. Club
 * isolation is verified on both the domain record and the shared
 * approval row.
 */
describe("contract approval workflow (real Postgres)", {
  skip: hasTestDatabase ? false : SKIP_REASON,
}, () => {
  let t: TestDatabase;
  let app: PgDatabase;

  const PLAYER_A = "11111111-0000-4000-8000-0000000000a1";
  const ACTOR = "ffffffff-0000-4000-8000-000000000001";

  before(async () => {
    t = await createTestDatabase("ctr-approvals-workflow");
    app = createPgDatabase({
      url: t.appUrl,
      max: 4,
      ssl: false,
      connectionTimeoutMs: 5000,
      statementTimeoutMs: 15_000,
      idleInTransactionTimeoutMs: 15_000,
    });
    await ensureSquadPlayer(t, CLUB_A, PLAYER_A);
  });

  after(async () => {
    await app.close();
    await t.drop();
  });

  const withClub = <T>(
    clubId: string,
    fn: (svc: ContractService) => Promise<T>,
  ) =>
    runWithClubContext(clubId, async () => {
      const db = await app.factory();
      return fn(new ContractService(db));
    });

  it("raises a pending shared approval on contract creation", async () => {
    const contract = await withClub(CLUB_A, (svc) =>
      svc.create(CLUB_A, ACTOR, {
        title: "First-team deal",
        playerId: PLAYER_A,
        startsOn: "2026-07-01",
        expiresOn: "2029-06-30",
      }),
    );
    assert.equal(contract.status, "draft");

    const approvals = await t.owner.query(
      `SELECT status, source_module, source_ref FROM shared_approvals
       WHERE club_id = $1 AND source_module = 'contracts'`,
      [CLUB_A],
    );
    assert.equal(approvals.rows.length, 1);
    assert.equal(approvals.rows[0].status, "pending");
    assert.equal(approvals.rows[0].source_ref, `contract:${contract.id}`);
  });

  it("approving the contract resolves the shared approval", async () => {
    const contract = await withClub(CLUB_A, async (svc) => {
      const created = await svc.create(CLUB_A, ACTOR, {
        title: "Academy scholarship",
        playerId: PLAYER_A,
      });
      const approved = await svc.approve(CLUB_A, ACTOR, created.id);
      return approved;
    });
    assert.equal(contract.status, "approved");

    const approvals = await t.owner.query(
      `SELECT status, decided_by_user_id FROM shared_approvals
       WHERE club_id = $1 AND source_ref = $2`,
      [CLUB_A, `contract:${contract.id}`],
    );
    assert.equal(approvals.rows.length, 1);
    assert.equal(approvals.rows[0].status, "approved");
    assert.equal(approvals.rows[0].decided_by_user_id, ACTOR);
  });

  it("keeps approvals and contracts isolated per club", async () => {
    // CLUB_B cannot see CLUB_A's contract or its shared approval.
    const listB = await runWithClubContext(CLUB_B, async () => {
      const db = await app.factory();
      const svc = new ContractService(db);
      return svc.list(CLUB_B, {});
    });
    assert.equal(listB.data.length, 0);

    const approvalsB = await t.owner.query(
      `SELECT COUNT(*)::text AS n FROM shared_approvals WHERE club_id = $1`,
      [CLUB_B],
    );
    assert.equal(approvalsB.rows[0].n, "0");
  });
});
