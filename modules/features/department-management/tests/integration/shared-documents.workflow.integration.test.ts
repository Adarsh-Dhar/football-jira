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
import { SharedDocumentService } from "../../../../shared/operations/services.ts";
import type { SharedDocumentStorage } from "../../../../shared/operations/services.ts";

/**
 * Document workflow against real Postgres with an in-memory
 * storage port: upload registers the document and stores bytes,
 * a second upload creates a linked new version, the register list
 * shows only the family head, version history resolves the whole
 * family, classification updates apply to the head, and download
 * URLs are minted through the storage port. Club isolation is
 * verified on reads.
 */
describe("shared documents workflow (real Postgres)", {
  skip: hasTestDatabase ? false : SKIP_REASON,
}, () => {
  let t: TestDatabase;
  let app: PgDatabase;

  const objects = new Map<string, Buffer>();
  const storage: SharedDocumentStorage = {
    async putObject({ key, body }) {
      objects.set(key, Buffer.from(body));
    },
    async createDownloadUrl({ key, expiresInSeconds }) {
      return `https://files.test/${key}?expires=${expiresInSeconds}`;
    },
  };

  before(async () => {
    t = await createTestDatabase("shared-docs-workflow");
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

  const withClub = <T>(
    clubId: string,
    fn: (svc: SharedDocumentService) => Promise<T>,
  ) =>
    runWithClubContext(clubId, async () => {
      const db = await app.factory();
      return fn(new SharedDocumentService(db, storage));
    });

  it("uploads, versions, classifies and downloads a document", async () => {
    const doc = await withClub(CLUB_A, (svc) =>
      svc.upload(CLUB_A, {
        title: "Season tactical handbook",
        category: "tactics",
        classification: "internal",
        fileName: "handbook-v1.pdf",
        contentType: "application/pdf",
        body: new TextEncoder().encode("v1 content"),
      }),
    );
    assert.equal(doc.version, 1);
    assert.equal(doc.classification, "internal");
    // The storage key never leaves the service; the fake port saw
    // exactly one object write for this upload.
    assert.equal(objects.size, 1);

    // Second upload against the same document creates version 2.
    const v2 = await withClub(CLUB_A, (svc) =>
      svc.uploadVersion(CLUB_A, doc.id, {
        fileName: "handbook-v2.pdf",
        contentType: "application/pdf",
        body: new TextEncoder().encode("v2 content"),
      }),
    );
    assert.ok(v2);
    assert.equal(v2!.version, 2);
    assert.equal(v2!.parentDocumentId, doc.id);
    assert.equal(v2!.rootDocumentId, doc.id);

    // The register lists only the family head (v2).
    const list = await withClub(CLUB_A, (svc) => svc.list(CLUB_A));
    const handbook = list.filter((d) => d.title === "Season tactical handbook");
    assert.equal(handbook.length, 1);
    assert.equal(handbook[0]!.version, 2);

    // Full version history resolves both versions.
    const versions = await withClub(CLUB_A, (svc) =>
      svc.listVersions(CLUB_A, doc.id),
    );
    assert.equal(versions.length, 2);
    assert.deepEqual(versions.map((v) => v.version), [1, 2]);

    // Classification controls apply to the head version.
    const updated = await withClub(CLUB_A, (svc) =>
      svc.update(CLUB_A, doc.id, { classification: "confidential" }),
    );
    assert.equal(updated!.classification, "confidential");

    // Download URL is minted through the storage port for the head.
    const download = await withClub(CLUB_A, (svc) =>
      svc.createDownloadUrl(CLUB_A, doc.id),
    );
    assert.ok(download);
    assert.match(download!.url, /files\.test\/clubs\//);
    assert.equal(download!.expiresInSeconds, 900);
  });

  it("enforces club isolation on document reads", async () => {
    const listB = await withClub(CLUB_B, (svc) => svc.list(CLUB_B));
    assert.equal(listB.length, 0);

    const docA = await t.owner.query(
      `SELECT id FROM shared_documents WHERE club_id = $1 LIMIT 1`,
      [CLUB_A],
    );
    assert.ok(docA.rows.length > 0);

    const stolen = await withClub(CLUB_B, (svc) =>
      svc.get(CLUB_B, docA.rows[0].id),
    );
    assert.equal(stolen, null);

    const urlB = await withClub(CLUB_B, (svc) =>
      svc.createDownloadUrl(CLUB_B, docA.rows[0].id),
    );
    assert.equal(urlB, null);
  });
});
