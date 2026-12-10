import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  GovernanceCalendarRepository,
  toGovernanceCalendar,
} from "../repositories/governance-calendar.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  governanceCalendarNotFound,
  governanceCalendarInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createGovernanceCalendarEvent, governanceCalendarEventNames } from "../events/index.ts";
import {
  GOVERNANCE_CALENDAR_STATUSES,
  GOVERNANCE_CALENDAR_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface GovernanceCalendarListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateGovernanceCalendarInput {
  title: string;
  dueOn: string;
  ownerId?: string;
}

export interface UpdateGovernanceCalendarInput {
  title?: string;
  dueOn?: string;
  ownerId?: string;
  status?: string;
}


export class GovernanceCalendarService {
  private readonly repo: GovernanceCalendarRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new GovernanceCalendarRepository(db);
  }

  async list(clubId: string, query: GovernanceCalendarListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !GOVERNANCE_CALENDAR_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown governance-calendar status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toGovernanceCalendar), total, page, limit);
  }

  async get(clubId: string, governance_calendarId: string) {
    const row = await this.repo.findById(clubId, governance_calendarId);
    if (!row) {
      throw governanceCalendarNotFound(governance_calendarId);
    }
    return toGovernanceCalendar(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateGovernanceCalendarInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new GovernanceCalendarRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        title: input.title,
        dueOn: input.dueOn,
        ownerId: input.ownerId,
      });

      await outbox.append(
        createGovernanceCalendarEvent(
          "created",
          toGovernanceCalendar(row),
          domainEventMeta(clubId, actorId, "governance_calendar", row.id, correlationId),
        ),
      );
      return row;
    });

    return toGovernanceCalendar(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    governance_calendarId: string,
    fields: UpdateGovernanceCalendarInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, governance_calendarId);
    if (!existing) {
      throw governanceCalendarNotFound(governance_calendarId);
    }

    if (fields.status !== undefined) {
      if (!GOVERNANCE_CALENDAR_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown governance-calendar status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          GOVERNANCE_CALENDAR_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw governanceCalendarInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new GovernanceCalendarRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, governance_calendarId, {
        title: fields.title,
        dueOn: fields.dueOn,
        ownerId: fields.ownerId,
        status: fields.status,
      });
      if (!row) {
        throw governanceCalendarNotFound(governance_calendarId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "governance_calendar",
        governance_calendarId,
        correlationId,
      );
      const mapped = toGovernanceCalendar(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createGovernanceCalendarEvent(
            fields.status as keyof typeof governanceCalendarEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createGovernanceCalendarEvent(
          "updated",
          { governance_calendarId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toGovernanceCalendar(updated);
  }

}

export async function getGovernanceCalendarService(): Promise<GovernanceCalendarService> {
  return new GovernanceCalendarService(await getDatabaseClient());
}
