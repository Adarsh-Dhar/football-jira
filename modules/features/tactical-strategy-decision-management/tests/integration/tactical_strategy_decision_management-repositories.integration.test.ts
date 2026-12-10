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
import { DecisionOptionRepository } from "../../repositories/decision-option.repository.ts";
import { DecisionRepository } from "../../repositories/decision.repository.ts";
import { FormationRepository } from "../../repositories/formation.repository.ts";
import { GamePlanRepository } from "../../repositories/game-plan.repository.ts";
import { LineupRepository } from "../../repositories/lineup.repository.ts";
import { OppositionAnalysisRepository } from "../../repositories/opposition-analysis.repository.ts";
import { PlayerRoleRepository } from "../../repositories/player-role.repository.ts";
import { SetPieceRepository } from "../../repositories/set-piece.repository.ts";
import { VideoSessionRepository } from "../../repositories/video-session.repository.ts";

/**
 * Repository round-trip tests for tactical-strategy-decision-management: every domain
 * repository creates a row, reads it back by id and proves
 * tenant isolation (other clubs cannot see it). Skips unless
 * TEST_ADMIN_DATABASE_URL and DATABASE_URL are set.
 */
describe("tactical-strategy-decision-management repositories (real Postgres)", {
  skip: hasTestDatabase ? false : SKIP_REASON,
}, () => {
  let t: TestDatabase;
  let app: PgDatabase;

  const as = <T>(club: string, fn: () => Promise<T>) =>
    runWithClubContext(club, fn);

  before(async () => {
    t = await createTestDatabase("tactical-strategy-decision-man-repos");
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

  it("DecisionOptionRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new DecisionOptionRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      decisionId: '00000000-0000-4000-8000-3d26f3e4e3cd',
      option: "smoke",
      rationale: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("DecisionRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new DecisionRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      context: "smoke",
      decidedOn: "2025-06-01",
      decisionMakerId: '00000000-0000-4000-8000-4d557da6bc04',
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("FormationRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new FormationRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      name: "smoke",
      structure: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("GamePlanRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new GamePlanRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      fixtureId: '00000000-0000-4000-8000-e6d60b72e828',
      title: "smoke",
      formation: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("LineupRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new LineupRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      gamePlanId: '00000000-0000-4000-8000-84f4e3eae049',
      lineup: {},
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("OppositionAnalysisRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new OppositionAnalysisRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      fixtureId: '00000000-0000-4000-8000-e6d60b72e828',
      opponent: "smoke",
      summaryRef: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("PlayerRoleRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new PlayerRoleRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      gamePlanId: '00000000-0000-4000-8000-84f4e3eae049',
      playerId: '00000000-0000-4000-8000-5e039910d669',
      role: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("SetPieceRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new SetPieceRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      name: "smoke",
      setPieceType: "smoke",
      diagramRef: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("VideoSessionRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new VideoSessionRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      scheduledAt: "2025-06-01",
      audience: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });
});
