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
import { BookingsRepository } from "../../repositories/bookings.repository.ts";
import { DisruptionsRepository } from "../../repositories/disruptions.repository.ts";
import { EquipmentShipmentsRepository } from "../../repositories/equipment-shipments.repository.ts";
import { ItinerariesRepository } from "../../repositories/itineraries.repository.ts";
import { TransfersRepository } from "../../repositories/transfers.repository.ts";
import { TravelDocumentsRepository } from "../../repositories/travel-documents.repository.ts";
import { TravelSafetyPlansRepository } from "../../repositories/travel-safety-plans.repository.ts";
import { TravellerManifestRepository } from "../../repositories/traveller-manifest.repository.ts";
import { TripsRepository } from "../../repositories/trips.repository.ts";

/**
 * Repository round-trip tests for travel-logistics-management: every domain
 * repository creates a row, reads it back by id and proves
 * tenant isolation (other clubs cannot see it). Skips unless
 * TEST_ADMIN_DATABASE_URL and DATABASE_URL are set.
 */
describe("travel-logistics-management repositories (real Postgres)", {
  skip: hasTestDatabase ? false : SKIP_REASON,
}, () => {
  let t: TestDatabase;
  let app: PgDatabase;

  const as = <T>(club: string, fn: () => Promise<T>) =>
    runWithClubContext(club, fn);

  before(async () => {
    t = await createTestDatabase("travel-logistics-management-repos");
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

  it("BookingsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new BookingsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      tripId: '00000000-0000-4000-8000-14ae8e2d5861',
      bookingType: "smoke",
      provider: "smoke",
      reference: "smoke",
      startsAt: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("DisruptionsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new DisruptionsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      tripId: '00000000-0000-4000-8000-14ae8e2d5861',
      description: "smoke",
      reportedAt: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("EquipmentShipmentsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new EquipmentShipmentsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      tripId: '00000000-0000-4000-8000-14ae8e2d5861',
      description: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("ItinerariesRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new ItinerariesRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      tripId: '00000000-0000-4000-8000-14ae8e2d5861',
      title: "smoke",
      items: {},
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("TransfersRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new TransfersRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      tripId: '00000000-0000-4000-8000-14ae8e2d5861',
      pickupAt: "2025-06-01",
      pickupLocation: "smoke",
      vehicleRef: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("TravelDocumentsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new TravelDocumentsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      tripId: '00000000-0000-4000-8000-14ae8e2d5861',
      personId: '00000000-0000-4000-8000-15c658d3609c',
      docType: "smoke",
      expiresOn: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("TravelSafetyPlansRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new TravelSafetyPlansRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      tripId: '00000000-0000-4000-8000-14ae8e2d5861',
      planRef: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("TravellerManifestRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new TravellerManifestRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      tripId: '00000000-0000-4000-8000-14ae8e2d5861',
      personId: '00000000-0000-4000-8000-15c658d3609c',
      personType: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("TripsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new TripsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      tripType: "smoke",
      departsAt: "2025-06-01",
      returnsAt: "2025-06-01",
      destination: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });
});
