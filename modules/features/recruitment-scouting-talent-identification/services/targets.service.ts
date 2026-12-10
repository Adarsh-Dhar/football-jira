import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  TargetsRepository,
  toTargets,
} from "../repositories/targets.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  targetsNotFound,
  targetsInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createTargetsEvent, targetsEventNames } from "../events/index.ts";
import {
  TARGETS_STATUSES,
  TARGETS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface TargetsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateTargetsInput {
  title: string;
  position?: string;
  currentClub?: string;
  providerRef?: string;
}

export interface UpdateTargetsInput {
  title?: string;
  position?: string;
  currentClub?: string;
  providerRef?: string;
  status?: string;
}


export class TargetsService {
  private readonly repo: TargetsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new TargetsRepository(db);
  }

  async list(clubId: string, query: TargetsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !TARGETS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown targets status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toTargets), total, page, limit);
  }

  async get(clubId: string, targetsId: string) {
    const row = await this.repo.findById(clubId, targetsId);
    if (!row) {
      throw targetsNotFound(targetsId);
    }
    return toTargets(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateTargetsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new TargetsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        title: input.title,
        position: input.position,
        currentClub: input.currentClub,
        providerRef: input.providerRef,
      });

      await outbox.append(
        createTargetsEvent(
          "created",
          toTargets(row),
          domainEventMeta(clubId, actorId, "targets", row.id, correlationId),
        ),
      );
      return row;
    });

    return toTargets(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    targetsId: string,
    fields: UpdateTargetsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, targetsId);
    if (!existing) {
      throw targetsNotFound(targetsId);
    }

    if (fields.status !== undefined) {
      if (!TARGETS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown targets status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          TARGETS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw targetsInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new TargetsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, targetsId, {
        title: fields.title,
        position: fields.position,
        currentClub: fields.currentClub,
        providerRef: fields.providerRef,
        status: fields.status,
      });
      if (!row) {
        throw targetsNotFound(targetsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "targets",
        targetsId,
        correlationId,
      );
      const mapped = toTargets(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createTargetsEvent(
            fields.status as keyof typeof targetsEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createTargetsEvent(
          "updated",
          { targetsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toTargets(updated);
  }

}

export async function getTargetsService(): Promise<TargetsService> {
  return new TargetsService(await getDatabaseClient());
}
