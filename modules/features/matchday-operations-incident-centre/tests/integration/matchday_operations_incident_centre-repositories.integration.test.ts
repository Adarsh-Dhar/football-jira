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
import { ChecklistItemsRepository } from "../../repositories/checklist-items.repository.ts";
import { EmergencyProceduresRepository } from "../../repositories/emergency-procedures.repository.ts";
import { IncidentsRepository } from "../../repositories/incidents.repository.ts";
import { MatchdayPlansRepository } from "../../repositories/matchday-plans.repository.ts";

/**
 * Repository round-trip tests for matchday-operations-incident-centre: every domain
 * repository creates a row, reads it back by id and proves
 * tenant isolation (other clubs cannot see it). Skips unless
 * TEST_ADMIN_DATABASE_URL and DATABASE_URL are set.
 */
describe("matchday-operations-incident-centre repositories (real Postgres)", {
  skip: hasTestDatabase ? false : SKIP_REASON,
}, () => {
  let t: TestDatabase;
  let app: PgDatabase;

  const as = <T>(club: string, fn: () => Promise<T>) =>
    runWithClubContext(club, fn);

  before(async () => {
    t = await createTestDatabase("matchday-operations-incident-c-repos");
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

  it("ChecklistItemsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new ChecklistItemsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      planId: '00000000-0000-4000-8000-3c89b8702407',
      departmentId: '00000000-0000-4000-8000-c6fc1b3e64c8',
      ownerId: '00000000-0000-4000-8000-b0ab4f7791b6',
      dueAt: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("EmergencyProceduresRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new EmergencyProceduresRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      procedureType: "smoke",
      documentKey: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("IncidentsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new IncidentsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      fixtureId: '00000000-0000-4000-8000-e6d60b72e828',
      severity: "smoke",
      location: "smoke",
      occurredAt: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("MatchdayPlansRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new MatchdayPlansRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      fixtureId: '00000000-0000-4000-8000-e6d60b72e828',
      startsAt: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });
});
