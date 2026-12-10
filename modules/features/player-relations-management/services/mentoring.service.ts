import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  MentoringRepository,
  toMentoring,
} from "../repositories/mentoring.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  mentoringNotFound,
  mentoringInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createMentoringEvent, mentoringEventNames } from "../events/index.ts";
import {
  MENTORING_STATUSES,
  MENTORING_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface MentoringListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateMentoringInput {
  mentorId: string;
  menteeId: string;
  startsOn?: string;
}

export interface UpdateMentoringInput {
  mentorId?: string;
  menteeId?: string;
  startsOn?: string;
  status?: string;
}


export class MentoringService {
  private readonly repo: MentoringRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new MentoringRepository(db);
  }

  async list(clubId: string, query: MentoringListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !MENTORING_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown mentoring status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toMentoring), total, page, limit);
  }

  async get(clubId: string, mentoringId: string) {
    const row = await this.repo.findById(clubId, mentoringId);
    if (!row) {
      throw mentoringNotFound(mentoringId);
    }
    return toMentoring(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateMentoringInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new MentoringRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        mentorId: input.mentorId,
        menteeId: input.menteeId,
        startsOn: input.startsOn,
      });

      await outbox.append(
        createMentoringEvent(
          "created",
          toMentoring(row),
          domainEventMeta(clubId, actorId, "mentoring", row.id, correlationId),
        ),
      );
      return row;
    });

    return toMentoring(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    mentoringId: string,
    fields: UpdateMentoringInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, mentoringId);
    if (!existing) {
      throw mentoringNotFound(mentoringId);
    }

    if (fields.status !== undefined) {
      if (!MENTORING_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown mentoring status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          MENTORING_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw mentoringInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new MentoringRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, mentoringId, {
        mentorId: fields.mentorId,
        menteeId: fields.menteeId,
        startsOn: fields.startsOn,
        status: fields.status,
      });
      if (!row) {
        throw mentoringNotFound(mentoringId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "mentoring",
        mentoringId,
        correlationId,
      );
      const mapped = toMentoring(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createMentoringEvent(
            fields.status as keyof typeof mentoringEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createMentoringEvent(
          "updated",
          { mentoringId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toMentoring(updated);
  }

}

export async function getMentoringService(): Promise<MentoringService> {
  return new MentoringService(await getDatabaseClient());
}
