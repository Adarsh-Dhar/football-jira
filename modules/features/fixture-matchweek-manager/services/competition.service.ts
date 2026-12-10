import { getDatabaseClient } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  CompetitionRepository,
  toCompetition,
} from "../repositories/competition.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  competitionNotFound,
  competitionInvalidStatus,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createCompetitionEvent } from "../events/index.ts";
import {
  COMPETITION_STATUSES,
  COMPETITION_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface CompetitionListQuery {
  status?: string;
  season?: string;
  search?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateCompetitionInput {
  name: string;
  season: string;
  competitionType?: string;
}

export interface UpdateCompetitionInput {
  name?: string;
  season?: string;
  competitionType?: string;
  status?: string;
}

export class CompetitionService {
  private readonly competitions: CompetitionRepository;

  constructor(private readonly db: SqlClient) {
    this.competitions = new CompetitionRepository(db);
  }

  async list(clubId: string, query: CompetitionListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !COMPETITION_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown competition status: ${query.status}`);
    }

    const { rows, total } = await this.competitions.list(clubId, {
      status: query.status,
      season: query.season,
      search: query.search,
      page,
      limit,
    });

    return paginatedResult(rows.map(toCompetition), total, page, limit);
  }

  async get(clubId: string, competitionId: string) {
    const row = await this.competitions.findById(clubId, competitionId);
    if (!row) {
      throw competitionNotFound(competitionId);
    }
    return toCompetition(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateCompetitionInput,
    correlationId?: string,
  ) {
    const competition = await this.competitions.create({
      clubId,
      name: input.name,
      season: input.season,
      competitionType: input.competitionType,
    });

    await new EventOutboxWriter(this.db).append(
      createCompetitionEvent(
        "created",
        toCompetition(competition),
        domainEventMeta(clubId, actorId, "competition", competition.id, correlationId),
      ),
    );

    return toCompetition(competition);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    competitionId: string,
    fields: UpdateCompetitionInput,
  ) {
    const existing = await this.competitions.findById(clubId, competitionId);
    if (!existing) {
      throw competitionNotFound(competitionId);
    }

    if (fields.status !== undefined) {
      if (!COMPETITION_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown competition status: ${fields.status}`);
      }
      if (fields.status !== existing.status) {
        if (!isValidTransition(COMPETITION_STATUS_TRANSITIONS, existing.status, fields.status)) {
          throw competitionInvalidStatus({
            from: existing.status,
            to: fields.status,
          });
        }
      }
    }

    const updated = await this.competitions.update(clubId, competitionId, {
      name: fields.name,
      season: fields.season,
      competitionType: fields.competitionType,
      status: fields.status,
    });
    if (!updated) {
      throw competitionNotFound(competitionId);
    }

    const meta = domainEventMeta(clubId, actorId, "competition", competitionId);
    const outbox = new EventOutboxWriter(this.db);

    if (fields.status === "completed" && existing.status !== "completed") {
      await outbox.append(
        createCompetitionEvent("completed", toCompetition(updated), meta),
      );
    } else {
      await outbox.append(
        createCompetitionEvent(
          "updated",
          { competitionId, changes: Object.keys(fields) },
          meta,
        ),
      );
    }

    return toCompetition(updated);
  }
}

export async function getCompetitionService(): Promise<CompetitionService> {
  return new CompetitionService(await getDatabaseClient());
}
