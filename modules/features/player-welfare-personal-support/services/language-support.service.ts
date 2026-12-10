import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  LanguageSupportRepository,
  toLanguageSupport,
} from "../repositories/language-support.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  languageSupportNotFound,
  languageSupportInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createLanguageSupportEvent, languageSupportEventNames } from "../events/index.ts";
import {
  LANGUAGE_SUPPORT_STATUSES,
  LANGUAGE_SUPPORT_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface LanguageSupportListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateLanguageSupportInput {
  playerId: string;
  language: string;
  provider?: string;
}

export interface UpdateLanguageSupportInput {
  playerId?: string;
  language?: string;
  provider?: string;
  status?: string;
}


export class LanguageSupportService {
  private readonly repo: LanguageSupportRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new LanguageSupportRepository(db);
  }

  async list(clubId: string, query: LanguageSupportListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !LANGUAGE_SUPPORT_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown language-support status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toLanguageSupport), total, page, limit);
  }

  async get(clubId: string, language_supportId: string) {
    const row = await this.repo.findById(clubId, language_supportId);
    if (!row) {
      throw languageSupportNotFound(language_supportId);
    }
    return toLanguageSupport(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateLanguageSupportInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new LanguageSupportRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        playerId: input.playerId,
        language: input.language,
        provider: input.provider,
      });

      await outbox.append(
        createLanguageSupportEvent(
          "created",
          toLanguageSupport(row),
          domainEventMeta(clubId, actorId, "language_support", row.id, correlationId),
        ),
      );
      return row;
    });

    return toLanguageSupport(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    language_supportId: string,
    fields: UpdateLanguageSupportInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, language_supportId);
    if (!existing) {
      throw languageSupportNotFound(language_supportId);
    }

    if (fields.status !== undefined) {
      if (!LANGUAGE_SUPPORT_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown language-support status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          LANGUAGE_SUPPORT_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw languageSupportInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new LanguageSupportRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, language_supportId, {
        playerId: fields.playerId,
        language: fields.language,
        provider: fields.provider,
        status: fields.status,
      });
      if (!row) {
        throw languageSupportNotFound(language_supportId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "language_support",
        language_supportId,
        correlationId,
      );
      const mapped = toLanguageSupport(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createLanguageSupportEvent(
            fields.status as keyof typeof languageSupportEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createLanguageSupportEvent(
          "updated",
          { language_supportId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toLanguageSupport(updated);
  }

}

export async function getLanguageSupportService(): Promise<LanguageSupportService> {
  return new LanguageSupportService(await getDatabaseClient());
}
