import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  ReputationIncidentsRepository,
  toReputationIncidents,
} from "../repositories/reputation-incidents.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  reputationIncidentsNotFound,
  reputationIncidentsInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createReputationIncidentsEvent, reputationIncidentsEventNames } from "../events/index.ts";
import {
  REPUTATION_INCIDENTS_STATUSES,
  REPUTATION_INCIDENTS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface ReputationIncidentsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateReputationIncidentsInput {
  title: string;
  severity?: string;
  reportedAt?: string;
}

export interface UpdateReputationIncidentsInput {
  title?: string;
  severity?: string;
  reportedAt?: string;
  status?: string;
}


export class ReputationIncidentsService {
  private readonly repo: ReputationIncidentsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new ReputationIncidentsRepository(db);
  }

  async list(clubId: string, query: ReputationIncidentsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !REPUTATION_INCIDENTS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown reputation-incidents status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toReputationIncidents), total, page, limit);
  }

  async get(clubId: string, reputation_incidentsId: string) {
    const row = await this.repo.findById(clubId, reputation_incidentsId);
    if (!row) {
      throw reputationIncidentsNotFound(reputation_incidentsId);
    }
    return toReputationIncidents(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateReputationIncidentsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new ReputationIncidentsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        title: input.title,
        severity: input.severity,
        reportedAt: input.reportedAt,
      });

      await outbox.append(
        createReputationIncidentsEvent(
          "created",
          toReputationIncidents(row),
          domainEventMeta(clubId, actorId, "reputation_incidents", row.id, correlationId),
        ),
      );
      return row;
    });

    return toReputationIncidents(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    reputation_incidentsId: string,
    fields: UpdateReputationIncidentsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, reputation_incidentsId);
    if (!existing) {
      throw reputationIncidentsNotFound(reputation_incidentsId);
    }

    if (fields.status !== undefined) {
      if (!REPUTATION_INCIDENTS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown reputation-incidents status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          REPUTATION_INCIDENTS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw reputationIncidentsInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new ReputationIncidentsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, reputation_incidentsId, {
        title: fields.title,
        severity: fields.severity,
        reportedAt: fields.reportedAt,
        status: fields.status,
      });
      if (!row) {
        throw reputationIncidentsNotFound(reputation_incidentsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "reputation_incidents",
        reputation_incidentsId,
        correlationId,
      );
      const mapped = toReputationIncidents(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createReputationIncidentsEvent(
            fields.status as keyof typeof reputationIncidentsEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createReputationIncidentsEvent(
          "updated",
          { reputation_incidentsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toReputationIncidents(updated);
  }

}

export async function getReputationIncidentsService(): Promise<ReputationIncidentsService> {
  return new ReputationIncidentsService(await getDatabaseClient());
}
