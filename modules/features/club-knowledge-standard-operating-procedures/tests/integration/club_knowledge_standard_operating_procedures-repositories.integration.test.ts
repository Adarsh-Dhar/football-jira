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
import { ChecklistsRepository } from "../../repositories/checklists.repository.ts";
import { DocumentVersionsRepository } from "../../repositories/document-versions.repository.ts";
import { DocumentsRepository } from "../../repositories/documents.repository.ts";
import { ProceduresRepository } from "../../repositories/procedures.repository.ts";
import { TemplatesRepository } from "../../repositories/templates.repository.ts";

/**
 * Repository round-trip tests for club-knowledge-standard-operating-procedures: every domain
 * repository creates a row, reads it back by id and proves
 * tenant isolation (other clubs cannot see it). Skips unless
 * TEST_ADMIN_DATABASE_URL and DATABASE_URL are set.
 */
describe("club-knowledge-standard-operating-procedures repositories (real Postgres)", {
  skip: hasTestDatabase ? false : SKIP_REASON,
}, () => {
  let t: TestDatabase;
  let app: PgDatabase;

  const as = <T>(club: string, fn: () => Promise<T>) =>
    runWithClubContext(club, fn);

  before(async () => {
    t = await createTestDatabase("club-knowledge-standard-operat-repos");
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
      documentId: '00000000-0000-4000-8000-ae0f57dd19d8',
      personId: '00000000-0000-4000-8000-15c658d3609c',
      acknowledgedAt: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("ChecklistsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new ChecklistsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      context: "smoke",
      items: {},
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("DocumentVersionsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new DocumentVersionsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      documentId: '00000000-0000-4000-8000-ae0f57dd19d8',
      versionLabel: "smoke",
      contentRef: "smoke",
      changeNote: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("DocumentsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new DocumentsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      docType: "smoke",
      ownerId: '00000000-0000-4000-8000-b0ab4f7791b6',
      summary: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("ProceduresRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new ProceduresRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      category: "smoke",
      ownerId: '00000000-0000-4000-8000-b0ab4f7791b6',
      contentRef: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("TemplatesRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new TemplatesRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      templateType: "smoke",
      contentRef: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });
});
