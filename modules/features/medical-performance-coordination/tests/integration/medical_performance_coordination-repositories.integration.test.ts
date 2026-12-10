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
import { AppointmentRepository } from "../../repositories/appointment.repository.ts";
import { AvailabilityFeedRepository } from "../../repositories/availability-feed.repository.ts";
import { ClearanceRequestRepository } from "../../repositories/clearance-request.repository.ts";
import { CoordinationTaskRepository } from "../../repositories/coordination-task.repository.ts";
import { MatchdayCoverRepository } from "../../repositories/matchday-cover.repository.ts";
import { ScreeningScheduleRepository } from "../../repositories/screening-schedule.repository.ts";
import { StaffRosterRepository } from "../../repositories/staff-roster.repository.ts";
import { SupplyRepository } from "../../repositories/supply.repository.ts";
import { SystemLinkRepository } from "../../repositories/system-link.repository.ts";
import { TreatmentRoomRepository } from "../../repositories/treatment-room.repository.ts";

/**
 * Repository round-trip tests for medical-performance-coordination: every domain
 * repository creates a row, reads it back by id and proves
 * tenant isolation (other clubs cannot see it). Skips unless
 * TEST_ADMIN_DATABASE_URL and DATABASE_URL are set.
 */
describe("medical-performance-coordination repositories (real Postgres)", {
  skip: hasTestDatabase ? false : SKIP_REASON,
}, () => {
  let t: TestDatabase;
  let app: PgDatabase;

  const as = <T>(club: string, fn: () => Promise<T>) =>
    runWithClubContext(club, fn);

  before(async () => {
    t = await createTestDatabase("medical-performance-coordinati-repos");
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

  it("AppointmentRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new AppointmentRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      playerId: '00000000-0000-4000-8000-5e039910d669',
      appointmentType: "smoke",
      scheduledAt: "2025-06-01",
      clinicianId: '00000000-0000-4000-8000-df67d8bd1a93',
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("AvailabilityFeedRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new AvailabilityFeedRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      playerId: '00000000-0000-4000-8000-5e039910d669',
      availabilityStatus: "smoke",
      sourceRef: "smoke",
      receivedAt: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("ClearanceRequestRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new ClearanceRequestRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      subjectId: '00000000-0000-4000-8000-f6c1c1b7adf5',
      requestType: "smoke",
      requestedOn: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("CoordinationTaskRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new CoordinationTaskRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      departmentId: '00000000-0000-4000-8000-c6fc1b3e64c8',
      dueOn: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("MatchdayCoverRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new MatchdayCoverRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      fixtureId: '00000000-0000-4000-8000-e6d60b72e828',
      staffId: '00000000-0000-4000-8000-b803f1a6973a',
      coverageType: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("ScreeningScheduleRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new ScreeningScheduleRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      scheduledOn: "2025-06-01",
      audience: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("StaffRosterRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new StaffRosterRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      staffId: '00000000-0000-4000-8000-b803f1a6973a',
      shiftDate: "2025-06-01",
      role: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("SupplyRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new SupplyRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      item: "smoke",
      quantity: 1,
      reorderLevel: 1,
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("SystemLinkRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new SystemLinkRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      externalSystem: "smoke",
      externalRef: "smoke",
      playerId: '00000000-0000-4000-8000-5e039910d669',
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("TreatmentRoomRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new TreatmentRoomRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      room: "smoke",
      startsAt: "2025-06-01",
      endsAt: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });
});
