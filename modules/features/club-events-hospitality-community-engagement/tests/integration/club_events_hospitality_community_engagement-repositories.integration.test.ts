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
import { AppearancesRepository } from "../../repositories/appearances.repository.ts";
import { EventReportsRepository } from "../../repositories/event-reports.repository.ts";
import { EventsRepository } from "../../repositories/events.repository.ts";
import { ExpenditureRepository } from "../../repositories/expenditure.repository.ts";
import { GuestsRepository } from "../../repositories/guests.repository.ts";
import { HospitalityPackagesRepository } from "../../repositories/hospitality-packages.repository.ts";
import { PartnersRepository } from "../../repositories/partners.repository.ts";
import { RegistrationsRepository } from "../../repositories/registrations.repository.ts";

/**
 * Repository round-trip tests for club-events-hospitality-community-engagement: every domain
 * repository creates a row, reads it back by id and proves
 * tenant isolation (other clubs cannot see it). Skips unless
 * TEST_ADMIN_DATABASE_URL and DATABASE_URL are set.
 */
describe("club-events-hospitality-community-engagement repositories (real Postgres)", {
  skip: hasTestDatabase ? false : SKIP_REASON,
}, () => {
  let t: TestDatabase;
  let app: PgDatabase;

  const as = <T>(club: string, fn: () => Promise<T>) =>
    runWithClubContext(club, fn);

  before(async () => {
    t = await createTestDatabase("club-events-hospitality-commun-repos");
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

  it("AppearancesRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new AppearancesRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      eventId: '00000000-0000-4000-8000-53cc4db543d7',
      playerId: '00000000-0000-4000-8000-5e039910d669',
      commitmentType: "smoke",
      startsAt: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("EventReportsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new EventReportsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      eventId: '00000000-0000-4000-8000-53cc4db543d7',
      title: "smoke",
      summary: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("EventsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new EventsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      eventType: "smoke",
      startsAt: "2025-06-01",
      venue: "smoke",
      description: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("ExpenditureRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new ExpenditureRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      eventId: '00000000-0000-4000-8000-53cc4db543d7',
      description: "smoke",
      amount: 1,
      currency: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("GuestsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new GuestsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      eventId: '00000000-0000-4000-8000-53cc4db543d7',
      guestName: "smoke",
      organisation: "smoke",
      invitedBy: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("HospitalityPackagesRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new HospitalityPackagesRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      name: "smoke",
      description: "smoke",
      capacity: 1,
      price: 1,
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("PartnersRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new PartnersRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      name: "smoke",
      partnerType: "smoke",
      contactName: "smoke",
      contactEmail: "smoke@example.com",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("RegistrationsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new RegistrationsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      eventId: '00000000-0000-4000-8000-53cc4db543d7',
      attendeeName: "smoke",
      attendeeType: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });
});
