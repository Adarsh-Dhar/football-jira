import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  AppointmentRepository,
  toAppointment,
} from "../repositories/appointment.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  appointmentNotFound,
  appointmentInvalidTransition,
  invalidInput,
} from "../errors/index.ts";
import { createAppointmentEvent } from "../events/index.ts";
import {
  APPOINTMENT_STATUSES,
  APPOINTMENT_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
  sameInstant,
} from "../utils/index.ts";

export interface AppointmentListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateAppointmentInput {
  playerId: string;
  appointmentType: string;
  scheduledAt: string;
  clinicianId?: string;
}

export interface UpdateAppointmentInput {
  playerId?: string;
  appointmentType?: string;
  scheduledAt?: string;
  clinicianId?: string;
  status?: string;
}

const TERMINAL = new Set(["completed", "cancelled", "no_show"]);

export class AppointmentService {
  private readonly appointments: AppointmentRepository;

  constructor(private readonly db: SqlClient) {
    this.appointments = new AppointmentRepository(db);
  }

  async list(clubId: string, query: AppointmentListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !APPOINTMENT_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown appointment status: ${query.status}`);
    }

    const { rows, total } = await this.appointments.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toAppointment), total, page, limit);
  }

  async get(clubId: string, appointmentId: string) {
    const row = await this.appointments.findById(clubId, appointmentId);
    if (!row) {
      throw appointmentNotFound(appointmentId);
    }
    return toAppointment(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateAppointmentInput,
    correlationId?: string,
  ) {
    const appointment = await withTransaction(this.db, async (tx) => {
      const repo = new AppointmentRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        playerId: input.playerId,
        appointmentType: input.appointmentType,
        scheduledAt: input.scheduledAt,
        clinicianId: input.clinicianId,
      });

      await outbox.append(
        createAppointmentEvent(
          "created",
          toAppointment(row),
          domainEventMeta(
            clubId,
            actorId,
            "appointment",
            row.id,
            correlationId,
          ),
        ),
      );
      return row;
    });

    return toAppointment(appointment);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    appointmentId: string,
    fields: UpdateAppointmentInput,
    correlationId?: string,
  ) {
    const existing = await this.appointments.findById(clubId, appointmentId);
    if (!existing) {
      throw appointmentNotFound(appointmentId);
    }

    if (TERMINAL.has(existing.status)) {
      throw appointmentInvalidTransition({
        reason: `Appointment ${appointmentId} is ${existing.status}`,
      });
    }

    if (fields.status !== undefined && fields.status !== existing.status) {
      if (!APPOINTMENT_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown appointment status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          APPOINTMENT_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw appointmentInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }

    const rescheduled =
      fields.scheduledAt !== undefined &&
      !sameInstant(fields.scheduledAt, existing.scheduled_at);

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new AppointmentRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, appointmentId, {
        playerId: fields.playerId,
        appointmentType: fields.appointmentType,
        scheduledAt: fields.scheduledAt,
        clinicianId: fields.clinicianId,
        status: fields.status,
      });
      if (!row) {
        throw appointmentNotFound(appointmentId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "appointment",
        appointmentId,
        correlationId,
      );
      const mapped = toAppointment(row);

      if (rescheduled) {
        await outbox.append(
          createAppointmentEvent(
            "rescheduled",
            {
              appointment: mapped,
              previousScheduledAt: existing.scheduled_at,
              newScheduledAt: fields.scheduledAt,
            },
            meta,
          ),
        );
      }

      if (fields.status && fields.status !== existing.status) {
        const key =
          fields.status === "no_show" ? "noShow" : fields.status;
        await outbox.append(
          createAppointmentEvent(key as never, mapped, {
            ...meta,
            causationId: meta.correlationId,
          }),
        );
      } else if (!rescheduled) {
        await outbox.append(
          createAppointmentEvent(
            "updated",
            { appointmentId, changes: Object.keys(fields) },
            meta,
          ),
        );
      }

      return row;
    });

    return toAppointment(updated);
  }
}

export async function getAppointmentService(): Promise<AppointmentService> {
  return new AppointmentService(await getDatabaseClient());
}
