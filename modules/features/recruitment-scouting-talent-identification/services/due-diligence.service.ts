import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  DueDiligenceRepository,
  toDueDiligence,
} from "../repositories/due-diligence.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  dueDiligenceNotFound,
  dueDiligenceInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createDueDiligenceEvent, dueDiligenceEventNames } from "../events/index.ts";
import {
  DUE_DILIGENCE_STATUSES,
  DUE_DILIGENCE_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface DueDiligenceListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateDueDiligenceInput {
  title: string;
  targetId?: string;
  findings?: string;
}

export interface UpdateDueDiligenceInput {
  title?: string;
  targetId?: string;
  findings?: string;
  status?: string;
}


export class DueDiligenceService {
  private readonly repo: DueDiligenceRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new DueDiligenceRepository(db);
  }

  async list(clubId: string, query: DueDiligenceListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !DUE_DILIGENCE_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown due-diligence status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toDueDiligence), total, page, limit);
  }

  async get(clubId: string, due_diligenceId: string) {
    const row = await this.repo.findById(clubId, due_diligenceId);
    if (!row) {
      throw dueDiligenceNotFound(due_diligenceId);
    }
    return toDueDiligence(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateDueDiligenceInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new DueDiligenceRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        title: input.title,
        targetId: input.targetId,
        findings: input.findings,
      });

      await outbox.append(
        createDueDiligenceEvent(
          "created",
          toDueDiligence(row),
          domainEventMeta(clubId, actorId, "due_diligence", row.id, correlationId),
        ),
      );
      return row;
    });

    return toDueDiligence(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    due_diligenceId: string,
    fields: UpdateDueDiligenceInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, due_diligenceId);
    if (!existing) {
      throw dueDiligenceNotFound(due_diligenceId);
    }

    if (fields.status !== undefined) {
      if (!DUE_DILIGENCE_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown due-diligence status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          DUE_DILIGENCE_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw dueDiligenceInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new DueDiligenceRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, due_diligenceId, {
        title: fields.title,
        targetId: fields.targetId,
        findings: fields.findings,
        status: fields.status,
      });
      if (!row) {
        throw dueDiligenceNotFound(due_diligenceId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "due_diligence",
        due_diligenceId,
        correlationId,
      );
      const mapped = toDueDiligence(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createDueDiligenceEvent(
            fields.status as keyof typeof dueDiligenceEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createDueDiligenceEvent(
          "updated",
          { due_diligenceId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toDueDiligence(updated);
  }

}

export async function getDueDiligenceService(): Promise<DueDiligenceService> {
  return new DueDiligenceService(await getDatabaseClient());
}
