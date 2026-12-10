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
import { AssetLibraryRepository } from "../../repositories/asset-library.repository.ts";
import { BrandPartnershipsRepository } from "../../repositories/brand-partnerships.repository.ts";
import { BrandProfilesRepository } from "../../repositories/brand-profiles.repository.ts";
import { BriefingsRepository } from "../../repositories/briefings.repository.ts";
import { ContentCalendarRepository } from "../../repositories/content-calendar.repository.ts";
import { ImageRightsConsentsRepository } from "../../repositories/image-rights-consents.repository.ts";
import { MediaAppearancesRepository } from "../../repositories/media-appearances.repository.ts";
import { MediaRequestsRepository } from "../../repositories/media-requests.repository.ts";
import { MediaTrainingRepository } from "../../repositories/media-training.repository.ts";
import { ReputationIncidentsRepository } from "../../repositories/reputation-incidents.repository.ts";
import { SponsorObligationsRepository } from "../../repositories/sponsor-obligations.repository.ts";
import { StatementsRepository } from "../../repositories/statements.repository.ts";

/**
 * Repository round-trip tests for player-pr-personal-branding-reputation: every domain
 * repository creates a row, reads it back by id and proves
 * tenant isolation (other clubs cannot see it). Skips unless
 * TEST_ADMIN_DATABASE_URL and DATABASE_URL are set.
 */
describe("player-pr-personal-branding-reputation repositories (real Postgres)", {
  skip: hasTestDatabase ? false : SKIP_REASON,
}, () => {
  let t: TestDatabase;
  let app: PgDatabase;

  const as = <T>(club: string, fn: () => Promise<T>) =>
    runWithClubContext(club, fn);

  before(async () => {
    t = await createTestDatabase("player-pr-personal-branding-re-repos");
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

  it("AssetLibraryRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new AssetLibraryRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      playerId: '00000000-0000-4000-8000-5e039910d669',
      assetType: "smoke",
      fileRef: "smoke",
      consentRef: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("BrandPartnershipsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new BrandPartnershipsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      playerId: '00000000-0000-4000-8000-5e039910d669',
      partner: "smoke",
      startsOn: "2025-06-01",
      endsOn: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("BrandProfilesRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new BrandProfilesRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      playerId: '00000000-0000-4000-8000-5e039910d669',
      positioning: "smoke",
      strategyRef: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("BriefingsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new BriefingsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      appearanceId: '00000000-0000-4000-8000-4c3d1935834a',
      contentRef: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("ContentCalendarRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new ContentCalendarRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      platform: "smoke",
      scheduledAt: "2025-06-01",
      playerId: '00000000-0000-4000-8000-5e039910d669',
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("ImageRightsConsentsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new ImageRightsConsentsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      playerId: '00000000-0000-4000-8000-5e039910d669',
      scope: "smoke",
      expiresOn: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("MediaAppearancesRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new MediaAppearancesRepository(db);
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

  it("MediaRequestsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new MediaRequestsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      outlet: "smoke",
      requestType: "smoke",
      requestedFor: "2025-06-01T10:00:00.000Z",
      playerId: '00000000-0000-4000-8000-5e039910d669',
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("MediaTrainingRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new MediaTrainingRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      playerId: '00000000-0000-4000-8000-5e039910d669',
      sessionOn: "2025-06-01",
      trainer: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("ReputationIncidentsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new ReputationIncidentsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      severity: "smoke",
      reportedAt: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("SponsorObligationsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new SponsorObligationsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      playerId: '00000000-0000-4000-8000-5e039910d669',
      sponsor: "smoke",
      obligationType: "smoke",
      dueOn: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("StatementsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new StatementsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      incidentId: '00000000-0000-4000-8000-281fe83c4da6',
      title: "smoke",
      bodyRef: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });
});
