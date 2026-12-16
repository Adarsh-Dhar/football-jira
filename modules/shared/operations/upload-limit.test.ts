import { describe, it } from "node:test";
import assert from "node:assert/strict";
import express from "express";

import { createSharedOperationsRouter } from "./router.ts";
import type { SqlClient } from "../eligibility/sql-client.ts";

/**
 * Boundary test for document uploads: the JSON body limit was
 * raised to 12mb so a base64-encoded 8 MiB file fits, while the
 * decoded-file cap stays at 8 MiB. Exercises the real router over
 * HTTP rather than the decoder in isolation.
 */

const CLUB = "club-1";
const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;

/** Minimal SqlClient: the upload path only INSERTs shared_documents. */
class UploadFakeDb implements SqlClient {
  async query<TRow = Record<string, unknown>>(
    text: string,
    params: unknown[] = [],
  ) {
    const sql = text.replace(/\s+/g, " ").trim();
    if (sql.startsWith("INSERT INTO shared_documents")) {
      const row = {
        id: "doc-1",
        club_id: params[0],
        title: params[1],
        category: params[2],
        storage_key: params[3],
        content_type: params[4],
        size_bytes: params[5],
        classification: params[6],
        uploaded_by_user_id: params[7],
        metadata: params[8],
        version: 1,
        parent_document_id: null,
        root_document_id: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      return { rows: [row as TRow], rowCount: 1 };
    }
    throw new Error(`UploadFakeDb: unhandled query: ${sql}`);
  }
}

class FakeStorage {
  objects = new Map<string, Buffer>();
  async putObject(input: { key: string; body: Buffer }) {
    this.objects.set(input.key, input.body);
  }
  async createDownloadUrl(input: { key: string }) {
    return `https://files.test/${input.key}`;
  }
}

function buildApp(storage: FakeStorage) {
  const app = express();
  // Mirror the production JSON limit (12mb) so the base64 payload
  // of an 8 MiB file is accepted by the body parser.
  app.use(express.json({ limit: "12mb" }));
  app.use(
    "/shared",
    createSharedOperationsRouter({
      authenticate: (req, _res, next) => {
        (req as express.Request & { clubId?: string }).clubId = CLUB;
        (req as express.Request & { auth?: unknown }).auth = {
          userId: "user-1",
          permissions: ["*"],
        };
        next();
      },
      requireClubContext: (_req, _res, next) => next(),
      requirePermission: () => (_req, _res, next) => next(),
      dbFactory: async () => new UploadFakeDb(),
      documentStorage: storage,
    }),
  );
  return app;
}

async function withServer(
  storage: FakeStorage,
  run: (baseUrl: string) => Promise<void>,
) {
  const app = buildApp(storage);
  const server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  const address = server.address();
  const port = typeof address === "object" && address ? address.port : 0;
  try {
    await run(`http://127.0.0.1:${port}`);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

describe("document upload size boundary", () => {
  it("accepts a file of exactly 8 MiB", async () => {
    const storage = new FakeStorage();
    await withServer(storage, async (baseUrl) => {
      const dataBase64 = Buffer.alloc(MAX_UPLOAD_BYTES, 1).toString("base64");
      const response = await fetch(`${baseUrl}/shared/documents/upload`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          title: "boundary.bin",
          fileName: "boundary.bin",
          contentType: "application/octet-stream",
          dataBase64,
        }),
      });
      assert.equal(response.status, 201);
      const payload = (await response.json()) as {
        data?: { sizeBytes?: number };
      };
      assert.equal(payload.data?.sizeBytes, MAX_UPLOAD_BYTES);
      assert.equal(storage.objects.size, 1);
      const stored = [...storage.objects.values()][0]!;
      assert.equal(stored.byteLength, MAX_UPLOAD_BYTES);
    });
  });

  it("rejects a file larger than 8 MiB with 413", async () => {
    const storage = new FakeStorage();
    await withServer(storage, async (baseUrl) => {
      const dataBase64 = Buffer.alloc(MAX_UPLOAD_BYTES + 1, 1).toString("base64");
      const response = await fetch(`${baseUrl}/shared/documents/upload`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          title: "too-big.bin",
          fileName: "too-big.bin",
          contentType: "application/octet-stream",
          dataBase64,
        }),
      });
      assert.equal(response.status, 413);
      assert.equal(storage.objects.size, 0);
    });
  });
});
