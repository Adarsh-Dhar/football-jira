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
import { AccommodationsRepository } from "../../repositories/accommodations.repository.ts";
import { FamilyTravelRepository } from "../../repositories/family-travel.repository.ts";
import { HousingSupportRepository } from "../../repositories/housing-support.repository.ts";
import { RelocationCasesRepository } from "../../repositories/relocation-cases.repository.ts";
import { RelocationTasksRepository } from "../../repositories/relocation-tasks.repository.ts";
import { ReservationsRepository } from "../../repositories/reservations.repository.ts";
import { RoomAllocationsRepository } from "../../repositories/room-allocations.repository.ts";
import { VisaApplicationsRepository } from "../../repositories/visa-applications.repository.ts";

/**
 * Repository round-trip tests for travel-accommodation-relocation: every domain
 * repository creates a row, reads it back by id and proves
 * tenant isolation (other clubs cannot see it). Skips unless
 * TEST_ADMIN_DATABASE_URL and DATABASE_URL are set.
 */
describe("travel-accommodation-relocation repositories (real Postgres)", {
  skip: hasTestDatabase ? false : SKIP_REASON,
}, () => {
  let t: TestDatabase;
  let app: PgDatabase;

  const as = <T>(club: string, fn: () => Promise<T>) =>
    runWithClubContext(club, fn);

  before(async () => {
    t = await createTestDatabase("travel-accommodation-relocatio-repos");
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

  it("AccommodationsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new AccommodationsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      name: "smoke",
      accommodationType: "smoke",
      address: "smoke",
      city: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("FamilyTravelRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new FamilyTravelRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      personId: '00000000-0000-4000-8000-15c658d3609c',
      familyMemberName: "smoke",
      tripId: '00000000-0000-4000-8000-14ae8e2d5861',
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("HousingSupportRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new HousingSupportRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      caseId: '00000000-0000-4000-8000-024df0aefa74',
      description: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("RelocationCasesRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new RelocationCasesRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      personId: '00000000-0000-4000-8000-15c658d3609c',
      personType: "smoke",
      arrivalOn: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("RelocationTasksRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new RelocationTasksRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      caseId: '00000000-0000-4000-8000-024df0aefa74',
      title: "smoke",
      dueOn: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("ReservationsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new ReservationsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      accommodationId: '00000000-0000-4000-8000-f232235d55ca',
      tripId: '00000000-0000-4000-8000-14ae8e2d5861',
      checkIn: "2025-06-01",
      checkOut: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("RoomAllocationsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new RoomAllocationsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      reservationId: '00000000-0000-4000-8000-fa2c3cc2058d',
      personId: '00000000-0000-4000-8000-15c658d3609c',
      roomLabel: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("VisaApplicationsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new VisaApplicationsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      personId: '00000000-0000-4000-8000-15c658d3609c',
      visaType: "smoke",
      submittedOn: "2025-06-01",
      decisionOn: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });
});
