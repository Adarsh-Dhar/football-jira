import { getDatabaseClient } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  MatchweekRepository,
  toMatchweek,
} from "../repositories/matchweek.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  matchweekNotFound,
  matchweekInvalidTransition,
  matchweekInvalidDates,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createMatchweekEvent } from "../events/index.ts";
import {
  MATCHWEEK_STATUSES,
  MATCHWEEK_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface MatchweekListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateMatchweekInput {
  label: string;
  startsOn: string;
  endsOn: string;
}

export interface UpdateMatchweekInput {
  label?: string;
  startsOn?: string;
  endsOn?: string;
  status?: string;
}

function assertDateRange(startsOn?: string, endsOn?: string) {
  if (startsOn && endsOn && endsOn < startsOn) {
    throw matchweekInvalidDates({ startsOn, endsOn });
  }
}

export class MatchweekService {
  private readonly matchweeks: MatchweekRepository;

  constructor(private readonly db: SqlClient) {
    this.matchweeks = new MatchweekRepository(db);
  }

  async list(clubId: string, query: MatchweekListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !MATCHWEEK_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown matchweek status: ${query.status}`);
    }

    const { rows, total } = await this.matchweeks.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toMatchweek), total, page, limit);
  }

  async get(clubId: string, matchweekId: string) {
    const row = await this.matchweeks.findById(clubId, matchweekId);
    if (!row) {
      throw matchweekNotFound(matchweekId);
    }
    return toMatchweek(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateMatchweekInput,
    correlationId?: string,
  ) {
    assertDateRange(input.startsOn, input.endsOn);

    const matchweek = await this.matchweeks.create({
      clubId,
      label: input.label,
      startsOn: input.startsOn,
      endsOn: input.endsOn,
    });

    await new EventOutboxWriter(this.db).append(
      createMatchweekEvent(
        "created",
        toMatchweek(matchweek),
        domainEventMeta(clubId, actorId, "matchweek", matchweek.id, correlationId),
      ),
    );

    return toMatchweek(matchweek);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    matchweekId: string,
    fields: UpdateMatchweekInput,
  ) {
    const existing = await this.matchweeks.findById(clubId, matchweekId);
    if (!existing) {
      throw matchweekNotFound(matchweekId);
    }

    if (existing.status === "completed") {
      throw matchweekInvalidTransition({
        reason: "Completed matchweeks cannot be modified",
      });
    }

    const nextStartsOn = fields.startsOn ?? String(existing.starts_on).slice(0, 10);
    const nextEndsOn = fields.endsOn ?? String(existing.ends_on).slice(0, 10);
    assertDateRange(nextStartsOn, nextEndsOn);

    if (fields.status !== undefined) {
      if (!MATCHWEEK_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown matchweek status: ${fields.status}`);
      }
      if (fields.status !== existing.status) {
        if (!isValidTransition(MATCHWEEK_STATUS_TRANSITIONS, existing.status, fields.status)) {
          throw matchweekInvalidTransition({
            from: existing.status,
            to: fields.status,
          });
        }
      }
    }

    const updated = await this.matchweeks.update(clubId, matchweekId, {
      label: fields.label,
      startsOn: fields.startsOn,
      endsOn: fields.endsOn,
      status: fields.status,
    });
    if (!updated) {
      throw matchweekNotFound(matchweekId);
    }

    const meta = domainEventMeta(clubId, actorId, "matchweek", matchweekId);
    const outbox = new EventOutboxWriter(this.db);

    if (fields.status === "active" && existing.status !== "active") {
      await outbox.append(
        createMatchweekEvent("activated", toMatchweek(updated), meta),
      );
    } else if (fields.status === "completed" && existing.status !== "completed") {
      await outbox.append(
        createMatchweekEvent("completed", toMatchweek(updated), meta),
      );
    } else {
      await outbox.append(
        createMatchweekEvent(
          "updated",
          { matchweekId, changes: Object.keys(fields) },
          meta,
        ),
      );
    }

    return toMatchweek(updated);
  }
}

export async function getMatchweekService(): Promise<MatchweekService> {
  return new MatchweekService(await getDatabaseClient());
}
