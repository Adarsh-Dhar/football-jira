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
import { BirthdaysRepository } from "../../repositories/birthdays.repository.ts";
import { CelebrationsRepository } from "../../repositories/celebrations.repository.ts";
import { DietaryRequirementsRepository } from "../../repositories/dietary-requirements.repository.ts";
import { DinnerPlansRepository } from "../../repositories/dinner-plans.repository.ts";
import { EventsRepository } from "../../repositories/events.repository.ts";
import { ExpensesRepository } from "../../repositories/expenses.repository.ts";
import { FeedbackRepository } from "../../repositories/feedback.repository.ts";
import { RecognitionsRepository } from "../../repositories/recognitions.repository.ts";
import { RsvpsRepository } from "../../repositories/rsvps.repository.ts";
import { SocialBudgetsRepository } from "../../repositories/social-budgets.repository.ts";
import { TraditionsRepository } from "../../repositories/traditions.repository.ts";
import { TransportRepository } from "../../repositories/transport.repository.ts";

/**
 * Repository round-trip tests for team-culture-social-activities-team-bonding: every domain
 * repository creates a row, reads it back by id and proves
 * tenant isolation (other clubs cannot see it). Skips unless
 * TEST_ADMIN_DATABASE_URL and DATABASE_URL are set.
 */
describe("team-culture-social-activities-team-bonding repositories (real Postgres)", {
  skip: hasTestDatabase ? false : SKIP_REASON,
}, () => {
  let t: TestDatabase;
  let app: PgDatabase;

  const as = <T>(club: string, fn: () => Promise<T>) =>
    runWithClubContext(club, fn);

  before(async () => {
    t = await createTestDatabase("team-culture-social-activities-repos");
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

  it("BirthdaysRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new BirthdaysRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      personName: "smoke",
      birthday: "2025-06-01",
      personId: '00000000-0000-4000-8000-15c658d3609c',
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("CelebrationsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new CelebrationsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      celebrationType: "smoke",
      occursOn: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("DietaryRequirementsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new DietaryRequirementsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      personId: '00000000-0000-4000-8000-15c658d3609c',
      eventId: '00000000-0000-4000-8000-53cc4db543d7',
      requirement: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("DinnerPlansRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new DinnerPlansRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      eventId: '00000000-0000-4000-8000-53cc4db543d7',
      restaurant: "smoke",
      reservationRef: "smoke",
      seating: {},
      menu: {},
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
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("ExpensesRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new ExpensesRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      eventId: '00000000-0000-4000-8000-53cc4db543d7',
      description: "smoke",
      amount: 1,
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("FeedbackRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new FeedbackRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      eventId: '00000000-0000-4000-8000-53cc4db543d7',
      rating: 1,
      comments: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("RecognitionsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new RecognitionsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      personId: '00000000-0000-4000-8000-15c658d3609c',
      title: "smoke",
      awardedOn: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("RsvpsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new RsvpsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      eventId: '00000000-0000-4000-8000-53cc4db543d7',
      personId: '00000000-0000-4000-8000-15c658d3609c',
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("SocialBudgetsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new SocialBudgetsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      season: "smoke",
      amount: 1,
      currency: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("TraditionsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new TraditionsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      description: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("TransportRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new TransportRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      eventId: '00000000-0000-4000-8000-53cc4db543d7',
      transportRef: "smoke",
      pickupAt: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });
});
