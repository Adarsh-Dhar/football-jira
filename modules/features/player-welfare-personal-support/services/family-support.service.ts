import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  FamilySupportRepository,
  toFamilySupport,
} from "../repositories/family-support.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  familySupportNotFound,
  familySupportInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createFamilySupportEvent, familySupportEventNames } from "../events/index.ts";
import {
  FAMILY_SUPPORT_STATUSES,
  FAMILY_SUPPORT_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface FamilySupportListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateFamilySupportInput {
  playerId: string;
  supportType: string;
}

export interface UpdateFamilySupportInput {
  playerId?: string;
  supportType?: string;
  status?: string;
}


export class FamilySupportService {
  private readonly repo: FamilySupportRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new FamilySupportRepository(db);
  }

  async list(clubId: string, query: FamilySupportListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !FAMILY_SUPPORT_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown family-support status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toFamilySupport), total, page, limit);
  }

  async get(clubId: string, family_supportId: string) {
    const row = await this.repo.findById(clubId, family_supportId);
    if (!row) {
      throw familySupportNotFound(family_supportId);
    }
    return toFamilySupport(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateFamilySupportInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new FamilySupportRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        playerId: input.playerId,
        supportType: input.supportType,
      });

      await outbox.append(
        createFamilySupportEvent(
          "created",
          toFamilySupport(row),
          domainEventMeta(clubId, actorId, "family_support", row.id, correlationId),
        ),
      );
      return row;
    });

    return toFamilySupport(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    family_supportId: string,
    fields: UpdateFamilySupportInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, family_supportId);
    if (!existing) {
      throw familySupportNotFound(family_supportId);
    }

    if (fields.status !== undefined) {
      if (!FAMILY_SUPPORT_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown family-support status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          FAMILY_SUPPORT_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw familySupportInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new FamilySupportRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, family_supportId, {
        playerId: fields.playerId,
        supportType: fields.supportType,
        status: fields.status,
      });
      if (!row) {
        throw familySupportNotFound(family_supportId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "family_support",
        family_supportId,
        correlationId,
      );
      const mapped = toFamilySupport(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createFamilySupportEvent(
            fields.status as keyof typeof familySupportEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createFamilySupportEvent(
          "updated",
          { family_supportId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toFamilySupport(updated);
  }

}

export async function getFamilySupportService(): Promise<FamilySupportService> {
  return new FamilySupportService(await getDatabaseClient());
}
