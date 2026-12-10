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
import { ApprovalsRepository } from "../../repositories/approvals.repository.ts";
import { DueDiligenceRepository } from "../../repositories/due-diligence.repository.ts";
import { MedicalRequestsRepository } from "../../repositories/medical-requests.repository.ts";
import { MeetingsRepository } from "../../repositories/meetings.repository.ts";
import { ReportsRepository } from "../../repositories/reports.repository.ts";
import { ScoutingAssignmentsRepository } from "../../repositories/scouting-assignments.repository.ts";
import { ScoutingReportsRepository } from "../../repositories/scouting-reports.repository.ts";
import { ShortlistsRepository } from "../../repositories/shortlists.repository.ts";
import { TargetsRepository } from "../../repositories/targets.repository.ts";
import { TrialsRepository } from "../../repositories/trials.repository.ts";

/**
 * Repository round-trip tests for recruitment-scouting-talent-identification: every domain
 * repository creates a row, reads it back by id and proves
 * tenant isolation (other clubs cannot see it). Skips unless
 * TEST_ADMIN_DATABASE_URL and DATABASE_URL are set.
 */
describe("recruitment-scouting-talent-identification repositories (real Postgres)", {
  skip: hasTestDatabase ? false : SKIP_REASON,
}, () => {
  let t: TestDatabase;
  let app: PgDatabase;

  const as = <T>(club: string, fn: () => Promise<T>) =>
    runWithClubContext(club, fn);

  before(async () => {
    t = await createTestDatabase("recruitment-scouting-talent-id-repos");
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

  it("ApprovalsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new ApprovalsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      targetId: '00000000-0000-4000-8000-67a9c66bba46',
      approverId: '00000000-0000-4000-8000-d2461d4d62a7',
      decidedAt: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("DueDiligenceRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new DueDiligenceRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      targetId: '00000000-0000-4000-8000-67a9c66bba46',
      findings: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("MedicalRequestsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new MedicalRequestsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      targetId: '00000000-0000-4000-8000-67a9c66bba46',
      scheduledAt: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("MeetingsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new MeetingsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      startsAt: "2025-06-01",
      minutes: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("ReportsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new ReportsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      period: "smoke",
      storageKey: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("ScoutingAssignmentsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new ScoutingAssignmentsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      scoutId: '00000000-0000-4000-8000-5f81cc40b0d5',
      targetId: '00000000-0000-4000-8000-67a9c66bba46',
      fixtureId: '00000000-0000-4000-8000-e6d60b72e828',
      dueOn: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("ScoutingReportsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new ScoutingReportsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      targetId: '00000000-0000-4000-8000-67a9c66bba46',
      authorId: '00000000-0000-4000-8000-e0d61127bd18',
      technical: "smoke",
      tactical: "smoke",
      summary: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("ShortlistsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new ShortlistsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      position: "smoke",
      requirements: {},
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("TargetsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new TargetsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      position: "smoke",
      currentClub: "smoke",
      providerRef: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("TrialsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new TrialsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      targetId: '00000000-0000-4000-8000-67a9c66bba46',
      startsOn: "2025-06-01",
      endsOn: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });
});
