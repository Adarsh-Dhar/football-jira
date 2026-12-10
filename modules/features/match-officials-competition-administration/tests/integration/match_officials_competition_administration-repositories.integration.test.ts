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
import { AdminReportsRepository } from "../../repositories/admin-reports.repository.ts";
import { AppealDeadlinesRepository } from "../../repositories/appeal-deadlines.repository.ts";
import { CompetitionRegistrationsRepository } from "../../repositories/competition-registrations.repository.ts";
import { CompetitionRulesRepository } from "../../repositories/competition-rules.repository.ts";
import { CorrespondenceRepository } from "../../repositories/correspondence.repository.ts";
import { DeadlinesRepository } from "../../repositories/deadlines.repository.ts";
import { DisciplinaryNoticesRepository } from "../../repositories/disciplinary-notices.repository.ts";
import { EligibilityChecksRepository } from "../../repositories/eligibility-checks.repository.ts";
import { MatchDocumentsRepository } from "../../repositories/match-documents.repository.ts";
import { MatchOfficialsRepository } from "../../repositories/match-officials.repository.ts";

/**
 * Repository round-trip tests for match-officials-competition-administration: every domain
 * repository creates a row, reads it back by id and proves
 * tenant isolation (other clubs cannot see it). Skips unless
 * TEST_ADMIN_DATABASE_URL and DATABASE_URL are set.
 */
describe("match-officials-competition-administration repositories (real Postgres)", {
  skip: hasTestDatabase ? false : SKIP_REASON,
}, () => {
  let t: TestDatabase;
  let app: PgDatabase;

  const as = <T>(club: string, fn: () => Promise<T>) =>
    runWithClubContext(club, fn);

  before(async () => {
    t = await createTestDatabase("match-officials-competition-ad-repos");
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

  it("AdminReportsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new AdminReportsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      periodStart: "2025-06-01",
      periodEnd: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("AppealDeadlinesRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new AppealDeadlinesRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      noticeId: '00000000-0000-4000-8000-7a2091020780',
      dueOn: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("CompetitionRegistrationsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new CompetitionRegistrationsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      competition: "smoke",
      season: "smoke",
      deadlineOn: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("CompetitionRulesRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new CompetitionRulesRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      competition: "smoke",
      ruleKey: "smoke",
      version: "smoke",
      ruleData: {},
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("CorrespondenceRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new CorrespondenceRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      subject: "smoke",
      direction: "smoke",
      sentOn: "2025-06-01",
      contentRef: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("DeadlinesRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new DeadlinesRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      dueOn: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("DisciplinaryNoticesRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new DisciplinaryNoticesRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      playerId: '00000000-0000-4000-8000-5e039910d669',
      noticeRef: "smoke",
      issuedOn: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("EligibilityChecksRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new EligibilityChecksRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      fixtureId: '00000000-0000-4000-8000-e6d60b72e828',
      playerId: '00000000-0000-4000-8000-5e039910d669',
      result: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("MatchDocumentsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new MatchDocumentsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      fixtureId: '00000000-0000-4000-8000-e6d60b72e828',
      docType: "smoke",
      fileRef: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("MatchOfficialsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new MatchOfficialsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      fixtureId: '00000000-0000-4000-8000-e6d60b72e828',
      officialName: "smoke",
      role: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });
});
