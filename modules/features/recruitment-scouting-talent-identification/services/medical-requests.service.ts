import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  MedicalRequestsRepository,
  toMedicalRequests,
} from "../repositories/medical-requests.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  medicalRequestsNotFound,
  medicalRequestsInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createMedicalRequestsEvent, medicalRequestsEventNames } from "../events/index.ts";
import {
  MEDICAL_REQUESTS_STATUSES,
  MEDICAL_REQUESTS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface MedicalRequestsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateMedicalRequestsInput {
  title: string;
  targetId?: string;
  scheduledAt?: string;
}

export interface UpdateMedicalRequestsInput {
  title?: string;
  targetId?: string;
  scheduledAt?: string;
  status?: string;
}


export class MedicalRequestsService {
  private readonly repo: MedicalRequestsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new MedicalRequestsRepository(db);
  }

  async list(clubId: string, query: MedicalRequestsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !MEDICAL_REQUESTS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown medical-requests status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toMedicalRequests), total, page, limit);
  }

  async get(clubId: string, medical_requestsId: string) {
    const row = await this.repo.findById(clubId, medical_requestsId);
    if (!row) {
      throw medicalRequestsNotFound(medical_requestsId);
    }
    return toMedicalRequests(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateMedicalRequestsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new MedicalRequestsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        title: input.title,
        targetId: input.targetId,
        scheduledAt: input.scheduledAt,
      });

      await outbox.append(
        createMedicalRequestsEvent(
          "created",
          toMedicalRequests(row),
          domainEventMeta(clubId, actorId, "medical_requests", row.id, correlationId),
        ),
      );
      return row;
    });

    return toMedicalRequests(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    medical_requestsId: string,
    fields: UpdateMedicalRequestsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, medical_requestsId);
    if (!existing) {
      throw medicalRequestsNotFound(medical_requestsId);
    }

    if (fields.status !== undefined) {
      if (!MEDICAL_REQUESTS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown medical-requests status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          MEDICAL_REQUESTS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw medicalRequestsInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new MedicalRequestsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, medical_requestsId, {
        title: fields.title,
        targetId: fields.targetId,
        scheduledAt: fields.scheduledAt,
        status: fields.status,
      });
      if (!row) {
        throw medicalRequestsNotFound(medical_requestsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "medical_requests",
        medical_requestsId,
        correlationId,
      );
      const mapped = toMedicalRequests(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createMedicalRequestsEvent(
            fields.status as keyof typeof medicalRequestsEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createMedicalRequestsEvent(
          "updated",
          { medical_requestsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toMedicalRequests(updated);
  }

}

export async function getMedicalRequestsService(): Promise<MedicalRequestsService> {
  return new MedicalRequestsService(await getDatabaseClient());
}
