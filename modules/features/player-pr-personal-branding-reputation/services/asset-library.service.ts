import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  AssetLibraryRepository,
  toAssetLibrary,
} from "../repositories/asset-library.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  assetLibraryNotFound,
  assetLibraryInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createAssetLibraryEvent, assetLibraryEventNames } from "../events/index.ts";
import {
  ASSET_LIBRARY_STATUSES,
  ASSET_LIBRARY_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface AssetLibraryListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateAssetLibraryInput {
  playerId?: string;
  assetType: string;
  fileRef?: string;
  consentRef?: string;
}

export interface UpdateAssetLibraryInput {
  playerId?: string;
  assetType?: string;
  fileRef?: string;
  consentRef?: string;
  status?: string;
}


export class AssetLibraryService {
  private readonly repo: AssetLibraryRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new AssetLibraryRepository(db);
  }

  async list(clubId: string, query: AssetLibraryListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !ASSET_LIBRARY_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown asset-library status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toAssetLibrary), total, page, limit);
  }

  async get(clubId: string, asset_libraryId: string) {
    const row = await this.repo.findById(clubId, asset_libraryId);
    if (!row) {
      throw assetLibraryNotFound(asset_libraryId);
    }
    return toAssetLibrary(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateAssetLibraryInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new AssetLibraryRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        playerId: input.playerId,
        assetType: input.assetType,
        fileRef: input.fileRef,
        consentRef: input.consentRef,
      });

      await outbox.append(
        createAssetLibraryEvent(
          "created",
          toAssetLibrary(row),
          domainEventMeta(clubId, actorId, "asset_library", row.id, correlationId),
        ),
      );
      return row;
    });

    return toAssetLibrary(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    asset_libraryId: string,
    fields: UpdateAssetLibraryInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, asset_libraryId);
    if (!existing) {
      throw assetLibraryNotFound(asset_libraryId);
    }

    if (fields.status !== undefined) {
      if (!ASSET_LIBRARY_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown asset-library status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          ASSET_LIBRARY_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw assetLibraryInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new AssetLibraryRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, asset_libraryId, {
        playerId: fields.playerId,
        assetType: fields.assetType,
        fileRef: fields.fileRef,
        consentRef: fields.consentRef,
        status: fields.status,
      });
      if (!row) {
        throw assetLibraryNotFound(asset_libraryId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "asset_library",
        asset_libraryId,
        correlationId,
      );
      const mapped = toAssetLibrary(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createAssetLibraryEvent(
            fields.status as keyof typeof assetLibraryEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createAssetLibraryEvent(
          "updated",
          { asset_libraryId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toAssetLibrary(updated);
  }

}

export async function getAssetLibraryService(): Promise<AssetLibraryService> {
  return new AssetLibraryService(await getDatabaseClient());
}
