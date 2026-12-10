import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  RelocationAssistanceRepository,
  toRelocationAssistance,
} from "../repositories/relocation-assistance.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  relocationAssistanceNotFound,
  relocationAssistanceInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createRelocationAssistanceEvent, relocationAssistanceEventNames } from "../events/index.ts";
import {
  RELOCATION_ASSISTANCE_STATUSES,
  RELOCATION_ASSISTANCE_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface RelocationAssistanceListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateRelocationAssistanceInput {
  playerId: string;
  arrivalOn?: string;
}

export interface UpdateRelocationAssistanceInput {
  playerId?: string;
  arrivalOn?: string;
  status?: string;
}


export class RelocationAssistanceService {
  private readonly repo: RelocationAssistanceRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new RelocationAssistanceRepository(db);
  }

  async list(clubId: string, query: RelocationAssistanceListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !RELOCATION_ASSISTANCE_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown relocation-assistance status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toRelocationAssistance), total, page, limit);
  }

  async get(clubId: string, relocation_assistanceId: string) {
    const row = await this.repo.findById(clubId, relocation_assistanceId);
    if (!row) {
      throw relocationAssistanceNotFound(relocation_assistanceId);
    }
    return toRelocationAssistance(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateRelocationAssistanceInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new RelocationAssistanceRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        playerId: input.playerId,
        arrivalOn: input.arrivalOn,
      });

      await outbox.append(
        createRelocationAssistanceEvent(
          "created",
          toRelocationAssistance(row),
          domainEventMeta(clubId, actorId, "relocation_assistance", row.id, correlationId),
        ),
      );
      return row;
    });

    return toRelocationAssistance(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    relocation_assistanceId: string,
    fields: UpdateRelocationAssistanceInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, relocation_assistanceId);
    if (!existing) {
      throw relocationAssistanceNotFound(relocation_assistanceId);
    }

    if (fields.status !== undefined) {
      if (!RELOCATION_ASSISTANCE_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown relocation-assistance status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          RELOCATION_ASSISTANCE_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw relocationAssistanceInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new RelocationAssistanceRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, relocation_assistanceId, {
        playerId: fields.playerId,
        arrivalOn: fields.arrivalOn,
        status: fields.status,
      });
      if (!row) {
        throw relocationAssistanceNotFound(relocation_assistanceId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "relocation_assistance",
        relocation_assistanceId,
        correlationId,
      );
      const mapped = toRelocationAssistance(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createRelocationAssistanceEvent(
            fields.status as keyof typeof relocationAssistanceEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createRelocationAssistanceEvent(
          "updated",
          { relocation_assistanceId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toRelocationAssistance(updated);
  }

}

export async function getRelocationAssistanceService(): Promise<RelocationAssistanceService> {
  return new RelocationAssistanceService(await getDatabaseClient());
}
