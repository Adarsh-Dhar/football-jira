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
import { AcknowledgementsRepository } from "../../repositories/acknowledgements.repository.ts";
import { ActionItemsRepository } from "../../repositories/action-items.repository.ts";
import { AnnouncementsRepository } from "../../repositories/announcements.repository.ts";
import { EscalationsRepository } from "../../repositories/escalations.repository.ts";
import { MeetingsRepository } from "../../repositories/meetings.repository.ts";
import { MessageThreadsRepository } from "../../repositories/message-threads.repository.ts";
import { SharedDocumentsRepository } from "../../repositories/shared-documents.repository.ts";

/**
 * Repository round-trip tests for communication-internal-collaboration: every domain
 * repository creates a row, reads it back by id and proves
 * tenant isolation (other clubs cannot see it). Skips unless
 * TEST_ADMIN_DATABASE_URL and DATABASE_URL are set.
 */
describe("communication-internal-collaboration repositories (real Postgres)", {
  skip: hasTestDatabase ? false : SKIP_REASON,
}, () => {
  let t: TestDatabase;
  let app: PgDatabase;

  const as = <T>(club: string, fn: () => Promise<T>) =>
    runWithClubContext(club, fn);

  before(async () => {
    t = await createTestDatabase("communication-internal-collabo-repos");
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

  it("AcknowledgementsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new AcknowledgementsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      subjectId: '00000000-0000-4000-8000-f6c1c1b7adf5',
      userId: '00000000-0000-4000-8000-8e44f0089b07',
      acknowledgedAt: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("ActionItemsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new ActionItemsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      meetingId: '00000000-0000-4000-8000-44ab9fd194f7',
      ownerId: '00000000-0000-4000-8000-b0ab4f7791b6',
      dueOn: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("AnnouncementsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new AnnouncementsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      body: "smoke",
      audience: "smoke",
      publishedAt: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("EscalationsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new EscalationsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      raisedById: '00000000-0000-4000-8000-3b534ff6b45e',
      ownerId: '00000000-0000-4000-8000-b0ab4f7791b6',
      severity: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("MeetingsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new MeetingsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      startsAt: "2025-06-01",
      endsAt: "2025-06-01",
      location: "smoke",
      minutes: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("MessageThreadsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new MessageThreadsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      departmentId: '00000000-0000-4000-8000-c6fc1b3e64c8',
      createdById: '00000000-0000-4000-8000-c15dde8e67c0',
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("SharedDocumentsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new SharedDocumentsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      storageKey: "smoke",
      audience: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });
});
