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
import { AppealRepository } from "../../repositories/appeal.repository.ts";
import { CardEventRepository } from "../../repositories/card-event.repository.ts";
import { EligibilityCheckRepository } from "../../repositories/eligibility-check.repository.ts";
import { InternalRestrictionRepository } from "../../repositories/internal-restriction.repository.ts";
import { ReportRepository } from "../../repositories/report.repository.ts";
import { SquadAlertRepository } from "../../repositories/squad-alert.repository.ts";
import { SuspensionMatchRepository } from "../../repositories/suspension-match.repository.ts";
import { SuspensionRepository } from "../../repositories/suspension.repository.ts";
import { ThresholdRuleRepository } from "../../repositories/threshold-rule.repository.ts";

/**
 * Repository round-trip tests for suspension-player-eligibility-management: every domain
 * repository creates a row, reads it back by id and proves
 * tenant isolation (other clubs cannot see it). Skips unless
 * TEST_ADMIN_DATABASE_URL and DATABASE_URL are set.
 */
describe("suspension-player-eligibility-management repositories (real Postgres)", {
  skip: hasTestDatabase ? false : SKIP_REASON,
}, () => {
  let t: TestDatabase;
  let app: PgDatabase;

  const as = <T>(club: string, fn: () => Promise<T>) =>
    runWithClubContext(club, fn);

  before(async () => {
    t = await createTestDatabase("suspension-player-eligibility--repos");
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

  it("AppealRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new AppealRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      suspensionId: '00000000-0000-4000-8000-57248c66cda8',
      deadlineOn: "2025-06-01",
      filedOn: "2025-06-01",
      status: "open",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("CardEventRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new CardEventRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      playerId: '00000000-0000-4000-8000-5e039910d669',
      competition: "smoke",
      cardType: "smoke",
      fixtureId: '00000000-0000-4000-8000-e6d60b72e828',
      occurredOn: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("EligibilityCheckRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new EligibilityCheckRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      fixtureId: '00000000-0000-4000-8000-e6d60b72e828',
      playerId: '00000000-0000-4000-8000-5e039910d669',
      result: "smoke",
      status: "eligible",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("InternalRestrictionRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new InternalRestrictionRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      playerId: '00000000-0000-4000-8000-5e039910d669',
      restrictionType: "smoke",
      reason: "smoke",
      startsOn: "2025-06-01",
      endsOn: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("ReportRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new ReportRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      fixtureId: '00000000-0000-4000-8000-e6d60b72e828',
      status: "requested",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("SquadAlertRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new SquadAlertRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      fixtureId: '00000000-0000-4000-8000-e6d60b72e828',
      playerId: '00000000-0000-4000-8000-5e039910d669',
      alertType: "smoke",
      raisedAt: "2025-06-01",
      status: "open",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("SuspensionMatchRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new SuspensionMatchRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      suspensionId: '00000000-0000-4000-8000-57248c66cda8',
      fixtureId: '00000000-0000-4000-8000-e6d60b72e828',
      served: false,
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("SuspensionRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new SuspensionRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      playerId: '00000000-0000-4000-8000-5e039910d669',
      competition: "smoke",
      reason: "smoke",
      matchesBanned: 1,
      status: "pending",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("ThresholdRuleRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new ThresholdRuleRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      competition: "smoke",
      ruleVersion: "smoke",
      yellowThreshold: 1,
      banMatches: 1,
      status: "draft",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });
});
