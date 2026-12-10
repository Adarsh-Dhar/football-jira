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
import { AccreditationsRepository } from "../../repositories/accreditations.repository.ts";
import { MediaRequestsRepository } from "../../repositories/media-requests.repository.ts";
import { PressConferencesRepository } from "../../repositories/press-conferences.repository.ts";
import { StatementsRepository } from "../../repositories/statements.repository.ts";

/**
 * Repository round-trip tests for media-communications-management: every domain
 * repository creates a row, reads it back by id and proves
 * tenant isolation (other clubs cannot see it). Skips unless
 * TEST_ADMIN_DATABASE_URL and DATABASE_URL are set.
 */
describe("media-communications-management repositories (real Postgres)", {
  skip: hasTestDatabase ? false : SKIP_REASON,
}, () => {
  let t: TestDatabase;
  let app: PgDatabase;

  const as = <T>(club: string, fn: () => Promise<T>) =>
    runWithClubContext(club, fn);

  before(async () => {
    t = await createTestDatabase("media-communications-managemen-repos");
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

  it("AccreditationsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new AccreditationsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      outlet: "smoke",
      fixtureId: '00000000-0000-4000-8000-e6d60b72e828',
      applicant: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("MediaRequestsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new MediaRequestsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      outlet: "smoke",
      requestedBy: "smoke",
      dueAt: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("PressConferencesRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new PressConferencesRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      fixtureId: '00000000-0000-4000-8000-e6d60b72e828',
      startsAt: "2025-06-01",
      spokespersonId: '00000000-0000-4000-8000-da5b985b23ee',
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("StatementsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new StatementsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      body: "smoke",
      spokespersonId: '00000000-0000-4000-8000-da5b985b23ee',
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });
});
