import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  PressConferencesRepository,
  toPressConferences,
} from "../repositories/press-conferences.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  pressConferencesNotFound,
  pressConferencesInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createPressConferencesEvent, pressConferencesEventNames } from "../events/index.ts";
import {
  PRESS_CONFERENCES_STATUSES,
  PRESS_CONFERENCES_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface PressConferencesListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreatePressConferencesInput {
  title: string;
  fixtureId?: string;
  startsAt?: string;
  spokespersonId?: string;
}

export interface UpdatePressConferencesInput {
  title?: string;
  fixtureId?: string;
  startsAt?: string;
  spokespersonId?: string;
  status?: string;
}


export class PressConferencesService {
  private readonly repo: PressConferencesRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new PressConferencesRepository(db);
  }

  async list(clubId: string, query: PressConferencesListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !PRESS_CONFERENCES_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown press-conferences status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toPressConferences), total, page, limit);
  }

  async get(clubId: string, press_conferencesId: string) {
    const row = await this.repo.findById(clubId, press_conferencesId);
    if (!row) {
      throw pressConferencesNotFound(press_conferencesId);
    }
    return toPressConferences(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreatePressConferencesInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new PressConferencesRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        title: input.title,
        fixtureId: input.fixtureId,
        startsAt: input.startsAt,
        spokespersonId: input.spokespersonId,
      });

      await outbox.append(
        createPressConferencesEvent(
          "created",
          toPressConferences(row),
          domainEventMeta(clubId, actorId, "press_conferences", row.id, correlationId),
        ),
      );
      return row;
    });

    return toPressConferences(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    press_conferencesId: string,
    fields: UpdatePressConferencesInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, press_conferencesId);
    if (!existing) {
      throw pressConferencesNotFound(press_conferencesId);
    }

    if (fields.status !== undefined) {
      if (!PRESS_CONFERENCES_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown press-conferences status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          PRESS_CONFERENCES_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw pressConferencesInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new PressConferencesRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, press_conferencesId, {
        title: fields.title,
        fixtureId: fields.fixtureId,
        startsAt: fields.startsAt,
        spokespersonId: fields.spokespersonId,
        status: fields.status,
      });
      if (!row) {
        throw pressConferencesNotFound(press_conferencesId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "press_conferences",
        press_conferencesId,
        correlationId,
      );
      const mapped = toPressConferences(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createPressConferencesEvent(
            fields.status as keyof typeof pressConferencesEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createPressConferencesEvent(
          "updated",
          { press_conferencesId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toPressConferences(updated);
  }

}

export async function getPressConferencesService(): Promise<PressConferencesService> {
  return new PressConferencesService(await getDatabaseClient());
}
