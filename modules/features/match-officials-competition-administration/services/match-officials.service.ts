import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  MatchOfficialsRepository,
  toMatchOfficials,
} from "../repositories/match-officials.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  matchOfficialsNotFound,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createMatchOfficialsEvent, matchOfficialsEventNames } from "../events/index.ts";
import {
  domainEventMeta,
  paginatedResult,
} from "../utils/index.ts";

export interface MatchOfficialsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateMatchOfficialsInput {
  fixtureId: string;
  officialName: string;
  role: string;
}

export interface UpdateMatchOfficialsInput {
  fixtureId?: string;
  officialName?: string;
  role?: string;
}


export class MatchOfficialsService {
  private readonly repo: MatchOfficialsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new MatchOfficialsRepository(db);
  }

  async list(clubId: string, query: MatchOfficialsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;


    const { rows, total } = await this.repo.list(clubId, {
      page,
      limit,
    });

    return paginatedResult(rows.map(toMatchOfficials), total, page, limit);
  }

  async get(clubId: string, match_officialsId: string) {
    const row = await this.repo.findById(clubId, match_officialsId);
    if (!row) {
      throw matchOfficialsNotFound(match_officialsId);
    }
    return toMatchOfficials(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateMatchOfficialsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new MatchOfficialsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        fixtureId: input.fixtureId,
        officialName: input.officialName,
        role: input.role,
      });

      await outbox.append(
        createMatchOfficialsEvent(
          "created",
          toMatchOfficials(row),
          domainEventMeta(clubId, actorId, "match_officials", row.id, correlationId),
        ),
      );
      return row;
    });

    return toMatchOfficials(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    match_officialsId: string,
    fields: UpdateMatchOfficialsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, match_officialsId);
    if (!existing) {
      throw matchOfficialsNotFound(match_officialsId);
    }



    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new MatchOfficialsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, match_officialsId, {
        fixtureId: fields.fixtureId,
        officialName: fields.officialName,
        role: fields.role,
      });
      if (!row) {
        throw matchOfficialsNotFound(match_officialsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "match_officials",
        match_officialsId,
        correlationId,
      );
      const mapped = toMatchOfficials(row);



      await outbox.append(
        createMatchOfficialsEvent(
          "updated",
          { match_officialsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toMatchOfficials(updated);
  }

}

export async function getMatchOfficialsService(): Promise<MatchOfficialsService> {
  return new MatchOfficialsService(await getDatabaseClient());
}
