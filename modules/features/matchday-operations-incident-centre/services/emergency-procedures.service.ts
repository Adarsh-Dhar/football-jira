import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  EmergencyProceduresRepository,
  toEmergencyProcedures,
} from "../repositories/emergency-procedures.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  emergencyProceduresNotFound,
  emergencyProceduresInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createEmergencyProceduresEvent, emergencyProceduresEventNames } from "../events/index.ts";
import {
  EMERGENCY_PROCEDURES_STATUSES,
  EMERGENCY_PROCEDURES_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface EmergencyProceduresListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateEmergencyProceduresInput {
  title: string;
  procedureType?: string;
  documentKey?: string;
}

export interface UpdateEmergencyProceduresInput {
  title?: string;
  procedureType?: string;
  documentKey?: string;
  status?: string;
}


export class EmergencyProceduresService {
  private readonly repo: EmergencyProceduresRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new EmergencyProceduresRepository(db);
  }

  async list(clubId: string, query: EmergencyProceduresListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !EMERGENCY_PROCEDURES_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown emergency-procedures status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toEmergencyProcedures), total, page, limit);
  }

  async get(clubId: string, emergency_proceduresId: string) {
    const row = await this.repo.findById(clubId, emergency_proceduresId);
    if (!row) {
      throw emergencyProceduresNotFound(emergency_proceduresId);
    }
    return toEmergencyProcedures(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateEmergencyProceduresInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new EmergencyProceduresRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        title: input.title,
        procedureType: input.procedureType,
        documentKey: input.documentKey,
      });

      await outbox.append(
        createEmergencyProceduresEvent(
          "created",
          toEmergencyProcedures(row),
          domainEventMeta(clubId, actorId, "emergency_procedures", row.id, correlationId),
        ),
      );
      return row;
    });

    return toEmergencyProcedures(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    emergency_proceduresId: string,
    fields: UpdateEmergencyProceduresInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, emergency_proceduresId);
    if (!existing) {
      throw emergencyProceduresNotFound(emergency_proceduresId);
    }

    if (fields.status !== undefined) {
      if (!EMERGENCY_PROCEDURES_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown emergency-procedures status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          EMERGENCY_PROCEDURES_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw emergencyProceduresInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new EmergencyProceduresRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, emergency_proceduresId, {
        title: fields.title,
        procedureType: fields.procedureType,
        documentKey: fields.documentKey,
        status: fields.status,
      });
      if (!row) {
        throw emergencyProceduresNotFound(emergency_proceduresId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "emergency_procedures",
        emergency_proceduresId,
        correlationId,
      );
      const mapped = toEmergencyProcedures(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createEmergencyProceduresEvent(
            fields.status as keyof typeof emergencyProceduresEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createEmergencyProceduresEvent(
          "updated",
          { emergency_proceduresId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toEmergencyProcedures(updated);
  }
  /** approve -> approved */
  async approve(
    clubId: string,
    actorId: string | undefined,
    emergency_proceduresId: string,
    correlationId?: string,
  ) {
    return this.transitionTo(
      clubId,
      actorId,
      emergency_proceduresId,
      "approved",
      correlationId,
    );
  }
  private async transitionTo(
    clubId: string,
    actorId: string | undefined,
    emergency_proceduresId: string,
    targetStatus: string,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, emergency_proceduresId);
    if (!existing) {
      throw emergencyProceduresNotFound(emergency_proceduresId);
    }
    if (
      !isValidTransition(
        EMERGENCY_PROCEDURES_STATUS_TRANSITIONS,
        existing.status,
        targetStatus,
      )
    ) {
      throw emergencyProceduresInvalidTransition({
        from: existing.status,
        to: targetStatus,
      });
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new EmergencyProceduresRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, emergency_proceduresId, {
        status: targetStatus,
      });
      if (!row) {
        throw emergencyProceduresNotFound(emergency_proceduresId);
      }

      await outbox.append(
        createEmergencyProceduresEvent(
          targetStatus as keyof typeof emergencyProceduresEventNames,
          toEmergencyProcedures(row),
          domainEventMeta(
            clubId,
            actorId,
            "emergency_procedures",
            emergency_proceduresId,
            correlationId,
          ),
        ),
      );
      return row;
    });

    return toEmergencyProcedures(updated);
  }

}

export async function getEmergencyProceduresService(): Promise<EmergencyProceduresService> {
  return new EmergencyProceduresService(await getDatabaseClient());
}
