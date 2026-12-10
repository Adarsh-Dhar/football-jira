import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  MatchdayCoverRepository,
  toMatchdayCover,
} from "../repositories/matchday-cover.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  matchdayCoverNotFound,
  matchdayCoverInvalidTransition,
  matchdayCoverStaffRequired,
  invalidInput,
} from "../errors/index.ts";
import { createMatchdayCoverEvent } from "../events/index.ts";
import {
  MATCHDAY_COVER_STATUSES,
  MATCHDAY_COVER_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface MatchdayCoverListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateMatchdayCoverInput {
  fixtureId: string;
  staffId?: string;
  coverageType: string;
}

export interface UpdateMatchdayCoverInput {
  fixtureId?: string;
  staffId?: string;
  coverageType?: string;
  status?: string;
}

export class MatchdayCoverService {
  private readonly cover: MatchdayCoverRepository;

  constructor(private readonly db: SqlClient) {
    this.cover = new MatchdayCoverRepository(db);
  }

  async list(clubId: string, query: MatchdayCoverListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (
      query.status &&
      !MATCHDAY_COVER_STATUSES.includes(query.status as never)
    ) {
      throw invalidInput(`Unknown matchday cover status: ${query.status}`);
    }

    const { rows, total } = await this.cover.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toMatchdayCover), total, page, limit);
  }

  async get(clubId: string, coverId: string) {
    const row = await this.cover.findById(clubId, coverId);
    if (!row) {
      throw matchdayCoverNotFound(coverId);
    }
    return toMatchdayCover(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateMatchdayCoverInput,
    correlationId?: string,
  ) {
    const entry = await withTransaction(this.db, async (tx) => {
      const repo = new MatchdayCoverRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        fixtureId: input.fixtureId,
        staffId: input.staffId,
        coverageType: input.coverageType,
      });

      await outbox.append(
        createMatchdayCoverEvent(
          "requested",
          toMatchdayCover(row),
          domainEventMeta(
            clubId,
            actorId,
            "matchday_cover",
            row.id,
            correlationId,
          ),
        ),
      );
      return row;
    });

    return toMatchdayCover(entry);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    coverId: string,
    fields: UpdateMatchdayCoverInput,
    correlationId?: string,
  ) {
    const existing = await this.cover.findById(clubId, coverId);
    if (!existing) {
      throw matchdayCoverNotFound(coverId);
    }

    if (fields.status !== undefined && fields.status !== existing.status) {
      if (!MATCHDAY_COVER_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown matchday cover status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          MATCHDAY_COVER_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw matchdayCoverInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }

    // Confirming cover requires an assigned staff member.
    const nextStaffId = fields.staffId !== undefined
      ? fields.staffId
      : existing.staff_id;
    if (
      fields.status === "confirmed" &&
      existing.status !== "confirmed" &&
      !nextStaffId
    ) {
      throw matchdayCoverStaffRequired({ coverId });
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new MatchdayCoverRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, coverId, {
        fixtureId: fields.fixtureId,
        staffId: fields.staffId,
        coverageType: fields.coverageType,
        status: fields.status,
      });
      if (!row) {
        throw matchdayCoverNotFound(coverId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "matchday_cover",
        coverId,
        correlationId,
      );
      const mapped = toMatchdayCover(row);

      if (fields.status === "confirmed" && existing.status !== "confirmed") {
        await outbox.append(
          createMatchdayCoverEvent("confirmed", mapped, {
            ...meta,
            causationId: meta.correlationId,
          }),
        );
      } else {
        await outbox.append(
          createMatchdayCoverEvent(
            fields.status && fields.status !== existing.status
              ? "updated"
              : "updated",
            { cover: mapped, changes: Object.keys(fields) },
            meta,
          ),
        );
      }

      return row;
    });

    return toMatchdayCover(updated);
  }
}

export async function getMatchdayCoverService(): Promise<MatchdayCoverService> {
  return new MatchdayCoverService(await getDatabaseClient());
}
