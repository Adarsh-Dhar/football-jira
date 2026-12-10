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
import { AssetsRepository } from "../../repositories/assets.repository.ts";
import { BookingsRepository } from "../../repositories/bookings.repository.ts";
import { CleaningSchedulesRepository } from "../../repositories/cleaning-schedules.repository.ts";
import { ContractorsRepository } from "../../repositories/contractors.repository.ts";
import { FacilitiesRepository } from "../../repositories/facilities.repository.ts";
import { IncidentsRepository } from "../../repositories/incidents.repository.ts";
import { InspectionsRepository } from "../../repositories/inspections.repository.ts";
import { MaintenanceSchedulesRepository } from "../../repositories/maintenance-schedules.repository.ts";
import { RepairRequestsRepository } from "../../repositories/repair-requests.repository.ts";
import { VehiclesRepository } from "../../repositories/vehicles.repository.ts";

/**
 * Repository round-trip tests for facilities-infrastructure-maintenance: every domain
 * repository creates a row, reads it back by id and proves
 * tenant isolation (other clubs cannot see it). Skips unless
 * TEST_ADMIN_DATABASE_URL and DATABASE_URL are set.
 */
describe("facilities-infrastructure-maintenance repositories (real Postgres)", {
  skip: hasTestDatabase ? false : SKIP_REASON,
}, () => {
  let t: TestDatabase;
  let app: PgDatabase;

  const as = <T>(club: string, fn: () => Promise<T>) =>
    runWithClubContext(club, fn);

  before(async () => {
    t = await createTestDatabase("facilities-infrastructure-main-repos");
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

  it("AssetsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new AssetsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      name: "smoke",
      assetTag: "smoke",
      category: "smoke",
      location: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("BookingsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new BookingsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      facilityId: '00000000-0000-4000-8000-f3e6b521b63c',
      title: "smoke",
      startsAt: "2025-06-01",
      endsAt: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("CleaningSchedulesRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new CleaningSchedulesRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      facilityId: '00000000-0000-4000-8000-f3e6b521b63c',
      task: "smoke",
      scheduledFor: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("ContractorsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new ContractorsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      name: "smoke",
      trade: "smoke",
      contactName: "smoke",
      contactEmail: "smoke@example.com",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("FacilitiesRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new FacilitiesRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      name: "smoke",
      facilityType: "smoke",
      location: "smoke",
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
      facilityId: '00000000-0000-4000-8000-f3e6b521b63c',
      title: "smoke",
      description: "smoke",
      occurredAt: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("InspectionsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new InspectionsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      facilityId: '00000000-0000-4000-8000-f3e6b521b63c',
      inspectionType: "smoke",
      inspectedOn: "2025-06-01",
      result: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("MaintenanceSchedulesRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new MaintenanceSchedulesRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      facilityId: '00000000-0000-4000-8000-f3e6b521b63c',
      task: "smoke",
      nextDueOn: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("RepairRequestsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new RepairRequestsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      facilityId: '00000000-0000-4000-8000-f3e6b521b63c',
      title: "smoke",
      description: "smoke",
      priority: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("VehiclesRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new VehiclesRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      registration: "smoke",
      vehicleType: "smoke",
      nextServiceOn: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });
});
