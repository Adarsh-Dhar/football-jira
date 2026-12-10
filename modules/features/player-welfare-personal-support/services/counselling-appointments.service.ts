import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  CounsellingAppointmentsRepository,
  toCounsellingAppointments,
} from "../repositories/counselling-appointments.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  counsellingAppointmentsNotFound,
  counsellingAppointmentsInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createCounsellingAppointmentsEvent, counsellingAppointmentsEventNames } from "../events/index.ts";
import {
  COUNSELLING_APPOINTMENTS_STATUSES,
  COUNSELLING_APPOINTMENTS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface CounsellingAppointmentsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateCounsellingAppointmentsInput {
  playerId: string;
  scheduledAt: string;
  providerRef?: string;
}

export interface UpdateCounsellingAppointmentsInput {
  playerId?: string;
  scheduledAt?: string;
  providerRef?: string;
  status?: string;
}


export class CounsellingAppointmentsService {
  private readonly repo: CounsellingAppointmentsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new CounsellingAppointmentsRepository(db);
  }

  async list(clubId: string, query: CounsellingAppointmentsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !COUNSELLING_APPOINTMENTS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown counselling-appointments status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toCounsellingAppointments), total, page, limit);
  }

  async get(clubId: string, counselling_appointmentsId: string) {
    const row = await this.repo.findById(clubId, counselling_appointmentsId);
    if (!row) {
      throw counsellingAppointmentsNotFound(counselling_appointmentsId);
    }
    return toCounsellingAppointments(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateCounsellingAppointmentsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new CounsellingAppointmentsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        playerId: input.playerId,
        scheduledAt: input.scheduledAt,
        providerRef: input.providerRef,
      });

      await outbox.append(
        createCounsellingAppointmentsEvent(
          "created",
          toCounsellingAppointments(row),
          domainEventMeta(clubId, actorId, "counselling_appointments", row.id, correlationId),
        ),
      );
      return row;
    });

    return toCounsellingAppointments(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    counselling_appointmentsId: string,
    fields: UpdateCounsellingAppointmentsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, counselling_appointmentsId);
    if (!existing) {
      throw counsellingAppointmentsNotFound(counselling_appointmentsId);
    }

    if (fields.status !== undefined) {
      if (!COUNSELLING_APPOINTMENTS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown counselling-appointments status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          COUNSELLING_APPOINTMENTS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw counsellingAppointmentsInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new CounsellingAppointmentsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, counselling_appointmentsId, {
        playerId: fields.playerId,
        scheduledAt: fields.scheduledAt,
        providerRef: fields.providerRef,
        status: fields.status,
      });
      if (!row) {
        throw counsellingAppointmentsNotFound(counselling_appointmentsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "counselling_appointments",
        counselling_appointmentsId,
        correlationId,
      );
      const mapped = toCounsellingAppointments(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createCounsellingAppointmentsEvent(
            fields.status as keyof typeof counsellingAppointmentsEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createCounsellingAppointmentsEvent(
          "updated",
          { counselling_appointmentsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toCounsellingAppointments(updated);
  }

}

export async function getCounsellingAppointmentsService(): Promise<CounsellingAppointmentsService> {
  return new CounsellingAppointmentsService(await getDatabaseClient());
}
