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
  hasTestDatabase,
  type TestDatabase,
} from "../../../../db/tests/helpers.ts";
import { AgentsRepository } from "../../repositories/agents.repository.ts";
import { BriefingsRepository } from "../../repositories/briefings.repository.ts";
import { QueriesRepository } from "../../repositories/queries.repository.ts";
import { SuggestionsRepository } from "../../repositories/suggestions.repository.ts";

/**
 * Repository round-trip tests for ai-football-operations-intelligence: every domain
 * repository creates a row, reads it back by id and proves
 * tenant isolation (other clubs cannot see it). Skips unless
 * TEST_ADMIN_DATABASE_URL and DATABASE_URL are set.
 */
describe("ai-football-operations-intelligence repositories (real Postgres)", {
  skip: hasTestDatabase ? false : SKIP_REASON,
}, () => {
  let t: TestDatabase;
  let app: PgDatabase;

  const as = <T>(club: string, fn: () => Promise<T>) =>
    runWithClubContext(club, fn);

  before(async () => {
    t = await createTestDatabase("ai-football-operations-intelli-repos");
    app = createPgDatabase({
      url: t.appUrl,
      max: 4,
      ssl: false,
      connectionTimeoutMs: 5000,
      statementTimeoutMs: 15_000,
      idleInTransactionTimeoutMs: 15_000,
    });
  });

  after(async () => {
    await app.close();
    await t.drop();
  });

  it("AgentsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new AgentsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      agentType: "smoke",
      purpose: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("BriefingsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new BriefingsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      periodOn: "2025-06-01",
      storageKey: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("QueriesRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new QueriesRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      userId: '00000000-0000-4000-8000-8e44f0089b07',
      agentId: '00000000-0000-4000-8000-1eae15a976e6',
      question: "smoke",
      answer: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("SuggestionsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new SuggestionsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      agentId: '00000000-0000-4000-8000-1eae15a976e6',
      rationale: "smoke",
      decidedById: '00000000-0000-4000-8000-99be703e1734',
      decidedAt: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });
});
