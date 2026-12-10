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
import { SquadAvailabilityRepository } from "../../repositories/availability.repository.ts";
import { SquadCalendarRepository } from "../../repositories/calendar.repository.ts";
import { EmergencyContactRepository } from "../../repositories/emergency-contact.repository.ts";
import { SquadMembershipRepository } from "../../repositories/membership.repository.ts";
import { OnboardingTaskRepository } from "../../repositories/onboarding-task.repository.ts";
import { SquadPlayerRepository } from "../../repositories/player.repository.ts";
import { SquadSelectionRepository } from "../../repositories/selection.repository.ts";
import { SquadRepository } from "../../repositories/squad.repository.ts";

/**
 * Repository round-trip tests for squad-player-coordination: every domain
 * repository creates a row, reads it back by id and proves
 * tenant isolation (other clubs cannot see it). Skips unless
 * TEST_ADMIN_DATABASE_URL and DATABASE_URL are set.
 */
describe("squad-player-coordination repositories (real Postgres)", {
  skip: hasTestDatabase ? false : SKIP_REASON,
}, () => {
  let t: TestDatabase;
  let app: PgDatabase;

  const as = <T>(club: string, fn: () => Promise<T>) =>
    runWithClubContext(club, fn);

  before(async () => {
    t = await createTestDatabase("squad-player-coordination-repos");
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

  it("SquadAvailabilityRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new SquadAvailabilityRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      playerId: '00000000-0000-4000-8000-5e039910d669',
      availabilityStatus: "smoke",
      sourceModule: "smoke",
      effectiveFrom: "2025-06-01",
      status: "current",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("SquadCalendarRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new SquadCalendarRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      playerId: '00000000-0000-4000-8000-5e039910d669',
      title: "smoke",
      startsAt: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("EmergencyContactRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new EmergencyContactRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      playerId: '00000000-0000-4000-8000-5e039910d669',
      contactName: "smoke",
      relationship: "smoke",
      phone: "+10000000000",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("SquadMembershipRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new SquadMembershipRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      squadId: '00000000-0000-4000-8000-e0bf1470b5c4',
      playerId: '00000000-0000-4000-8000-5e039910d669',
      joinedOn: "2025-06-01",
      status: "active",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("OnboardingTaskRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new OnboardingTaskRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      playerId: '00000000-0000-4000-8000-5e039910d669',
      department: "smoke",
      title: "smoke",
      status: "open",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("SquadPlayerRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new SquadPlayerRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      fullName: "smoke",
      squadNumber: 1,
      position: "smoke",
      dateOfBirth: "2025-06-01",
      nationality: "smoke",
      status: "active",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("SquadSelectionRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new SquadSelectionRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      fixtureId: '00000000-0000-4000-8000-e6d60b72e828',
      playerId: '00000000-0000-4000-8000-5e039910d669',
      selectionType: "smoke",
      status: "proposed",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("SquadRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new SquadRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      name: "smoke",
      season: "smoke",
      squadType: "smoke",
      status: "active",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });
});
