import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  SponsorObligationsRepository,
  toSponsorObligations,
} from "../repositories/sponsor-obligations.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  sponsorObligationsNotFound,
  sponsorObligationsInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createSponsorObligationsEvent, sponsorObligationsEventNames } from "../events/index.ts";
import {
  SPONSOR_OBLIGATIONS_STATUSES,
  SPONSOR_OBLIGATIONS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface SponsorObligationsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateSponsorObligationsInput {
  playerId: string;
  sponsor: string;
  obligationType?: string;
  dueOn?: string;
}

export interface UpdateSponsorObligationsInput {
  playerId?: string;
  sponsor?: string;
  obligationType?: string;
  dueOn?: string;
  status?: string;
}


export class SponsorObligationsService {
  private readonly repo: SponsorObligationsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new SponsorObligationsRepository(db);
  }

  async list(clubId: string, query: SponsorObligationsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !SPONSOR_OBLIGATIONS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown sponsor-obligations status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toSponsorObligations), total, page, limit);
  }

  async get(clubId: string, sponsor_obligationsId: string) {
    const row = await this.repo.findById(clubId, sponsor_obligationsId);
    if (!row) {
      throw sponsorObligationsNotFound(sponsor_obligationsId);
    }
    return toSponsorObligations(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateSponsorObligationsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new SponsorObligationsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        playerId: input.playerId,
        sponsor: input.sponsor,
        obligationType: input.obligationType,
        dueOn: input.dueOn,
      });

      await outbox.append(
        createSponsorObligationsEvent(
          "created",
          toSponsorObligations(row),
          domainEventMeta(clubId, actorId, "sponsor_obligations", row.id, correlationId),
        ),
      );
      return row;
    });

    return toSponsorObligations(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    sponsor_obligationsId: string,
    fields: UpdateSponsorObligationsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, sponsor_obligationsId);
    if (!existing) {
      throw sponsorObligationsNotFound(sponsor_obligationsId);
    }

    if (fields.status !== undefined) {
      if (!SPONSOR_OBLIGATIONS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown sponsor-obligations status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          SPONSOR_OBLIGATIONS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw sponsorObligationsInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new SponsorObligationsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, sponsor_obligationsId, {
        playerId: fields.playerId,
        sponsor: fields.sponsor,
        obligationType: fields.obligationType,
        dueOn: fields.dueOn,
        status: fields.status,
      });
      if (!row) {
        throw sponsorObligationsNotFound(sponsor_obligationsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "sponsor_obligations",
        sponsor_obligationsId,
        correlationId,
      );
      const mapped = toSponsorObligations(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createSponsorObligationsEvent(
            fields.status as keyof typeof sponsorObligationsEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createSponsorObligationsEvent(
          "updated",
          { sponsor_obligationsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toSponsorObligations(updated);
  }

}

export async function getSponsorObligationsService(): Promise<SponsorObligationsService> {
  return new SponsorObligationsService(await getDatabaseClient());
}
