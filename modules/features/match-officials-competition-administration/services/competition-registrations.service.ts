import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  CompetitionRegistrationsRepository,
  toCompetitionRegistrations,
} from "../repositories/competition-registrations.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  competitionRegistrationsNotFound,
  competitionRegistrationsInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createCompetitionRegistrationsEvent, competitionRegistrationsEventNames } from "../events/index.ts";
import {
  COMPETITION_REGISTRATIONS_STATUSES,
  COMPETITION_REGISTRATIONS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface CompetitionRegistrationsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateCompetitionRegistrationsInput {
  competition: string;
  season: string;
  deadlineOn?: string;
}

export interface UpdateCompetitionRegistrationsInput {
  competition?: string;
  season?: string;
  deadlineOn?: string;
  status?: string;
}


export class CompetitionRegistrationsService {
  private readonly repo: CompetitionRegistrationsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new CompetitionRegistrationsRepository(db);
  }

  async list(clubId: string, query: CompetitionRegistrationsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !COMPETITION_REGISTRATIONS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown competition-registrations status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toCompetitionRegistrations), total, page, limit);
  }

  async get(clubId: string, competition_registrationsId: string) {
    const row = await this.repo.findById(clubId, competition_registrationsId);
    if (!row) {
      throw competitionRegistrationsNotFound(competition_registrationsId);
    }
    return toCompetitionRegistrations(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateCompetitionRegistrationsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new CompetitionRegistrationsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        competition: input.competition,
        season: input.season,
        deadlineOn: input.deadlineOn,
      });

      await outbox.append(
        createCompetitionRegistrationsEvent(
          "created",
          toCompetitionRegistrations(row),
          domainEventMeta(clubId, actorId, "competition_registrations", row.id, correlationId),
        ),
      );
      return row;
    });

    return toCompetitionRegistrations(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    competition_registrationsId: string,
    fields: UpdateCompetitionRegistrationsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, competition_registrationsId);
    if (!existing) {
      throw competitionRegistrationsNotFound(competition_registrationsId);
    }

    if (fields.status !== undefined) {
      if (!COMPETITION_REGISTRATIONS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown competition-registrations status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          COMPETITION_REGISTRATIONS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw competitionRegistrationsInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new CompetitionRegistrationsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, competition_registrationsId, {
        competition: fields.competition,
        season: fields.season,
        deadlineOn: fields.deadlineOn,
        status: fields.status,
      });
      if (!row) {
        throw competitionRegistrationsNotFound(competition_registrationsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "competition_registrations",
        competition_registrationsId,
        correlationId,
      );
      const mapped = toCompetitionRegistrations(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createCompetitionRegistrationsEvent(
            fields.status as keyof typeof competitionRegistrationsEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createCompetitionRegistrationsEvent(
          "updated",
          { competition_registrationsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toCompetitionRegistrations(updated);
  }

}

export async function getCompetitionRegistrationsService(): Promise<CompetitionRegistrationsService> {
  return new CompetitionRegistrationsService(await getDatabaseClient());
}
