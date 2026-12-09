import { randomUUID } from "node:crypto";
import { extname } from "node:path";

import {
  getDatabaseClient,
  withTransaction,
} from "../database/index.ts";
import type { SqlClient } from "../database/database.types.ts";
import {
  documentNotFound,
  documentVerificationFailed,
  documentUploadTooLarge,
  guardianNotFound,
  invalidDocument,
  playerNotFound,
} from "../errors/index.ts";
import { createDocumentEvent } from "../events/index.ts";
import {
  createAcademyIntegrations,
  LocalDiskStorageClient,
  type S3StorageClient,
} from "../integrations/index.ts";
import { GuardianRepository } from "../repositories/guardian.repository.ts";
import { PlayerRepository } from "../repositories/player.repository.ts";
import {
  DocumentRepository,
  toDocument,
  toDocumentVerification,
} from "../repositories/document.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

const OWNER_TYPES = [
  "player",
  "guardian",
  "coach",
  "team",
  "contract",
  "registration",
  "case",
] as const;

const CLASSIFICATIONS = [
  "public",
  "internal",
  "confidential",
  "restricted",
] as const;

interface DocumentStorage {
  putObject(input: {
    key: string;
    body: Buffer;
    contentType: string;
  }): Promise<void>;
  createDownloadUrl(input: {
    key: string;
    expiresInSeconds?: number;
  }): Promise<string>;
  deleteObject(key: string): Promise<void>;
}

function getStorage(): DocumentStorage {
  // ACADEMY_DOCUMENT_STORAGE=local forces the disk driver for
  // development; =s3 requires AWS_* configuration. Default is
  // auto: S3 when configured, local disk otherwise.
  const driver = process.env.ACADEMY_DOCUMENT_STORAGE;
  const s3 =
    driver === "local"
      ? undefined
      : (createAcademyIntegrations().storage as
          | S3StorageClient
          | undefined);
  if (s3) {
    return s3;
  }
  if (driver === "s3") {
    throw new Error(
      "ACADEMY_DOCUMENT_STORAGE=s3 requires AWS_REGION and AWS_S3_BUCKET",
    );
  }
  return new LocalDiskStorageClient();
}

function domainEventMeta(
  clubId: string,
  actorId: string | undefined,
  documentId: string,
  correlationId?: string,
) {
  return {
    clubId,
    aggregateType: "document",
    aggregateId: documentId,
    correlationId: correlationId ?? randomUUID(),
    actorId,
  };
}

function storageKeyFor(
  clubId: string,
  documentId: string,
  fileName: string,
): string {
  const ext = extname(fileName).slice(0, 16) || ".bin";
  return `clubs/${clubId}/documents/${documentId}/${randomUUID()}${ext}`;
}

export interface UploadedFileInput {
  originalname?: string;
  mimetype?: string;
  size?: number;
  buffer?: Buffer;
}

export interface DocumentListQuery {
  playerId?: string;
  guardianId?: string;
  documentType?: string;
  verificationStatus?: string;
  page?: number;
  limit?: number;
}

export interface RegisterDocumentInput {
  playerId?: string;
  guardianId?: string;
  documentType: string;
  title?: string;
  expiryDate?: string;
  classification?: string;
}

export interface VerifyDocumentInput {
  decision: "verified" | "rejected";
  notes?: string;
}

export class DocumentService {
  private readonly documents: DocumentRepository;
  private readonly players: PlayerRepository;
  private readonly guardians: GuardianRepository;
  private readonly storage: DocumentStorage;

  constructor(private readonly db: SqlClient) {
    this.documents = new DocumentRepository(db);
    this.players = new PlayerRepository(db);
    this.guardians = new GuardianRepository(db);
    this.storage = getStorage();
  }

  private async assertOwner(
    clubId: string,
    ownerType: string,
    ownerId: string,
  ) {
    if (ownerType === "player") {
      const player = await this.players.findById(clubId, ownerId);
      if (!player) {
        throw playerNotFound(ownerId);
      }
    } else if (ownerType === "guardian") {
      const guardian = await this.guardians.findById(
        clubId,
        ownerId,
      );
      if (!guardian) {
        throw guardianNotFound(ownerId);
      }
    }
  }

  async list(clubId: string, query: DocumentListQuery) {
    const { rows, total } = await this.documents.list(clubId, {
      playerId: query.playerId,
      guardianId: query.guardianId,
      documentType: query.documentType,
      verificationStatus: query.verificationStatus,
      page: query.page ?? 1,
      limit: query.limit ?? 25,
    });

    return {
      data: rows.map(toDocument),
      meta: {
        total,
        page: query.page ?? 1,
        limit: query.limit ?? 25,
      },
    };
  }

  async getPlayerDocuments(clubId: string, playerId: string) {
    const player = await this.players.findById(clubId, playerId);
    if (!player) {
      throw playerNotFound(playerId);
    }
    const rows = await this.documents.listForOwner(
      clubId,
      "player",
      playerId,
    );
    return rows.map(toDocument);
  }

  async get(clubId: string, documentId: string) {
    const row = await this.documents.findById(clubId, documentId);
    if (!row) {
      throw documentNotFound(documentId);
    }
    return toDocument(row);
  }

  async registerDocument(
    clubId: string,
    actorId: string | undefined,
    input: RegisterDocumentInput & {
      ownerType?: string;
      ownerId?: string;
    },
    correlationId?: string,
  ) {
    const ownerType =
      input.ownerType ??
      (input.playerId
        ? "player"
        : input.guardianId
          ? "guardian"
          : undefined);
    const ownerId = input.playerId ?? input.guardianId;

    if (!ownerType || !ownerId) {
      throw invalidDocument(
        "a playerId or guardianId is required",
      );
    }
    if (
      !OWNER_TYPES.includes(ownerType as never) ||
      input.classification &&
        !CLASSIFICATIONS.includes(input.classification as never)
    ) {
      throw invalidDocument("unknown owner type or classification");
    }

    await this.assertOwner(clubId, ownerType, ownerId);

    // A registered document without a file is a placeholder
    // record; it uses a sentinel storage key until content is
    // uploaded via PUT /:documentId.
    const documentId = randomUUID();
    const row = await this.documents.create({
      clubId,
      ownerType,
      ownerId,
      documentType: input.documentType,
      title: input.title,
      fileName: `${input.documentType}.pending`,
      mimeType: "application/octet-stream",
      sizeBytes: 0,
      storageKey: `clubs/${clubId}/documents/${documentId}/pending`,
      classification: input.classification,
      expiresAt: input.expiryDate,
      uploadedBy: actorId ?? "system",
    });

    await new EventOutboxWriter(this.db).append(
      createDocumentEvent(
        "uploaded",
        toDocument(row),
        domainEventMeta(clubId, actorId, row.id, correlationId),
      ),
    );

    return toDocument(row);
  }

  async uploadDocument(
    clubId: string,
    actorId: string | undefined,
    input: {
      playerId?: string;
      guardianId?: string;
      documentType: string;
      title?: string;
      expiryDate?: string;
      classification?: string;
    },
    file: UploadedFileInput | undefined,
    correlationId?: string,
  ) {
    if (!file?.buffer) {
      throw invalidDocument("no file content was provided");
    }
    if (file.size !== undefined && file.size > MAX_UPLOAD_BYTES) {
      throw documentUploadTooLarge(
        file.size,
        MAX_UPLOAD_BYTES,
      );
    }
    if (file.buffer.length > MAX_UPLOAD_BYTES) {
      throw documentUploadTooLarge(
        file.buffer.length,
        MAX_UPLOAD_BYTES,
      );
    }

    const ownerType = input.playerId ? "player" : "guardian";
    const ownerId = (input.playerId ?? input.guardianId) as string;
    if (!ownerId) {
      throw invalidDocument(
        "a playerId or guardianId is required",
      );
    }
    await this.assertOwner(clubId, ownerType, ownerId);

    const documentId = randomUUID();
    const storageKey = storageKeyFor(
      clubId,
      documentId,
      file.originalname ?? "document",
    );

    await this.storage.putObject({
      key: storageKey,
      body: file.buffer,
      contentType: file.mimetype ?? "application/octet-stream",
    });

    const row = await withTransaction(this.db, async (tx) => {
      const repo = new DocumentRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const created = await repo.create({
        clubId,
        ownerType,
        ownerId,
        documentType: input.documentType,
        title:
          input.title ??
          file.originalname ??
          input.documentType,
        fileName: file.originalname ?? "document",
        mimeType: file.mimetype ?? "application/octet-stream",
        sizeBytes: file.buffer?.length ?? file.size ?? 0,
        storageKey,
        classification: input.classification,
        expiresAt: input.expiryDate,
        uploadedBy: actorId ?? "system",
      });

      await outbox.append(
        createDocumentEvent(
          "uploaded",
          toDocument(created),
          domainEventMeta(clubId, actorId, created.id, correlationId),
        ),
      );
      return created;
    });

    return toDocument(row);
  }

  async createDownloadUrl(
    clubId: string,
    documentId: string,
  ) {
    const row = await this.documents.findById(clubId, documentId);
    if (!row) {
      throw documentNotFound(documentId);
    }
    if (row.status === "deleted") {
      throw documentNotFound(documentId);
    }

    const url = await this.storage.createDownloadUrl({
      key: row.storage_key,
      expiresInSeconds: 300,
    });

    return {
      documentId,
      url,
      expiresInSeconds: 300,
      fileName: row.file_name,
      mimeType: row.mime_type,
    };
  }

  async replaceDocument(
    clubId: string,
    actorId: string | undefined,
    documentId: string,
    file: UploadedFileInput | undefined,
    correlationId?: string,
  ) {
    const existing = await this.documents.findById(
      clubId,
      documentId,
    );
    if (!existing) {
      throw documentNotFound(documentId);
    }
    if (!file?.buffer) {
      throw invalidDocument("no file content was provided");
    }
    if (file.buffer.length > MAX_UPLOAD_BYTES) {
      throw documentUploadTooLarge(
        file.buffer.length,
        MAX_UPLOAD_BYTES,
      );
    }

    const storageKey = storageKeyFor(
      clubId,
      documentId,
      file.originalname ?? existing.file_name,
    );

    await this.storage.putObject({
      key: storageKey,
      body: file.buffer,
      contentType: file.mimetype ?? existing.mime_type,
    });

    // Best-effort cleanup of the superseded object.
    if (
      existing.storage_key &&
      existing.storage_key !== storageKey
    ) {
      await this.storage
        .deleteObject(existing.storage_key)
        .catch(() => undefined);
    }

    const updated = await withTransaction(
      this.db,
      async (tx) => {
        const repo = new DocumentRepository(tx);
        const outbox = new EventOutboxWriter(tx);
        const row = await repo.update(clubId, documentId, {
          fileName: file.originalname ?? existing.file_name,
          mimeType:
            file.mimetype ?? existing.mime_type,
          sizeBytes: file.buffer?.length ?? file.size ?? 0,
          storageKey,
          status: "uploaded",
          verifiedBy: null,
          verifiedAt: null,
        });
        if (!row) {
          throw documentNotFound(documentId);
        }

        await outbox.append(
          createDocumentEvent(
            "uploaded",
            { documentId, replaced: true },
            domainEventMeta(clubId, actorId, documentId, correlationId),
          ),
        );
        return row;
      },
    );

    return toDocument(updated);
  }

  async verifyDocument(
    clubId: string,
    actorId: string | undefined,
    documentId: string,
    input: VerifyDocumentInput,
    correlationId?: string,
  ) {
    return this.decide(clubId, actorId, documentId, input, true, correlationId);
  }

  async rejectDocument(
    clubId: string,
    actorId: string | undefined,
    documentId: string,
    input: VerifyDocumentInput,
    correlationId?: string,
  ) {
    return this.decide(clubId, actorId, documentId, input, false, correlationId);
  }

  private async decide(
    clubId: string,
    actorId: string | undefined,
    documentId: string,
    input: VerifyDocumentInput,
    approve: boolean,
    correlationId?: string,
  ) {
    const existing = await this.documents.findById(
      clubId,
      documentId,
    );
    if (!existing) {
      throw documentNotFound(documentId);
    }
    if (existing.status === "deleted") {
      throw documentNotFound(documentId);
    }
    if (input.decision !== (approve ? "verified" : "rejected")) {
      throw documentVerificationFailed(documentId);
    }

    const decision = approve ? "verified" : "rejected";

    const result = await withTransaction(this.db, async (tx) => {
      const repo = new DocumentRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, documentId, {
        status: decision,
        verifiedBy: actorId ?? null,
        verifiedAt: new Date().toISOString(),
      });
      if (!row) {
        throw documentNotFound(documentId);
      }

      await repo.addVerification({
        clubId,
        documentId,
        decision,
        notes: input.notes,
        actorId,
      });

      await outbox.append(
        createDocumentEvent(
          approve ? "verified" : "rejected",
          toDocument(row),
          domainEventMeta(clubId, actorId, documentId, correlationId),
        ),
      );
      return row;
    });

    return toDocument(result);
  }

  async recordExpiry(
    clubId: string,
    actorId: string | undefined,
    documentId: string,
    expiryDate: string,
  ) {
    const existing = await this.documents.findById(
      clubId,
      documentId,
    );
    if (!existing) {
      throw documentNotFound(documentId);
    }
    if (existing.status === "deleted") {
      throw documentNotFound(documentId);
    }

    const updated = await this.documents.update(
      clubId,
      documentId,
      { expiresAt: expiryDate },
    );
    if (!updated) {
      throw documentNotFound(documentId);
    }

    // Flip status to expired when the recorded date is in
    // the past.
    if (expiryDate < new Date().toISOString().slice(0, 10)) {
      await this.documents.update(clubId, documentId, {
        status: "expired",
      });
    }

    return toDocument(updated);
  }

  async getVerificationHistory(clubId: string, documentId: string) {
    const existing = await this.documents.findById(
      clubId,
      documentId,
    );
    if (!existing) {
      throw documentNotFound(documentId);
    }
    const rows = await this.documents.listVerifications(
      clubId,
      documentId,
    );
    return rows.map(toDocumentVerification);
  }

  /** Job support: mark documents past their expiry. */
  async markExpired(clubId: string): Promise<number> {
    const rows = await this.documents.findExpiring(clubId, 0);
    let count = 0;
    for (const row of rows) {
      const updated = await this.documents.update(
        clubId,
        row.id,
        { status: "expired" },
      );
      if (updated) {
        count += 1;
        await new EventOutboxWriter(this.db).append(
          createDocumentEvent(
            "expired",
            toDocument(updated),
            domainEventMeta(clubId, undefined, row.id),
          ),
        );
      }
    }
    return count;
  }
}

export async function getDocumentService(): Promise<DocumentService> {
  return new DocumentService(await getDatabaseClient());
}
