import type { SqlClient } from "../database/index.ts";
import {
  getDatabaseClient,
  withTransaction,
} from "../database/index.ts";
import {
  dependencyInvalidTransition,
  dependencyNotFound,
  dependencySelfReference,
} from "../errors/index.ts";
import {
  canResolveDependency,
} from "../utils/index.ts";
import type { DependencyStatus } from "../types/index.ts";
import { createDependencyEvent } from "../events/index.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  DependencyRepository,
  toDependency,
} from "../repositories/dependency.repository.ts";
import { domainEventMeta } from "./domain-events.ts";

export interface DependencyListQuery {
  status?: string;
  departmentId?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateDependencyInput {
  title: string;
  fromTaskId?: string;
  toTaskId?: string;
  departmentId?: string;
}

export interface UpdateDependencyInput {
  title?: string;
  fromTaskId?: string;
  toTaskId?: string;
  departmentId?: string;
}

function assertNoSelfReference(input: {
  fromTaskId?: string;
  toTaskId?: string;
}): void {
  if (
    input.fromTaskId &&
    input.toTaskId &&
    input.fromTaskId === input.toTaskId
  ) {
    throw dependencySelfReference({
      taskId: input.fromTaskId,
    });
  }
}

export class DependencyService {
  private readonly dependencies: DependencyRepository;

  constructor(private readonly db: SqlClient) {
    this.dependencies = new DependencyRepository(db);
  }

  async list(clubId: string, query: DependencyListQuery) {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 25;

    const { rows, total } = await this.dependencies.list(
      clubId,
      {
        status: query.status,
        departmentId: query.departmentId,
        page,
        limit: pageSize,
      },
    );

    return {
      data: rows.map(toDependency),
      meta: { total, page, pageSize },
    };
  }

  async get(clubId: string, dependencyId: string) {
    const row = await this.dependencies.findById(
      clubId,
      dependencyId,
    );
    if (!row) {
      throw dependencyNotFound(dependencyId);
    }
    return toDependency(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateDependencyInput,
    correlationId?: string,
  ) {
    assertNoSelfReference(input);

    const row = await this.dependencies.create({
      clubId,
      title: input.title,
      fromTaskId: input.fromTaskId,
      toTaskId: input.toTaskId,
      departmentId: input.departmentId,
    });

    await new EventOutboxWriter(this.db).append(
      createDependencyEvent(
        "created",
        toDependency(row),
        domainEventMeta(
          clubId,
          actorId,
          "dependency",
          row.id,
          correlationId,
        ),
      ),
    );

    return toDependency(row);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    dependencyId: string,
    fields: UpdateDependencyInput,
    correlationId?: string,
  ) {
    const existing = await this.dependencies.findById(
      clubId,
      dependencyId,
    );
    if (!existing) {
      throw dependencyNotFound(dependencyId);
    }

    assertNoSelfReference({
      fromTaskId: fields.fromTaskId ?? existing.from_task_id ?? undefined,
      toTaskId: fields.toTaskId ?? existing.to_task_id ?? undefined,
    });

    const updated = await this.dependencies.update(
      clubId,
      dependencyId,
      {
        title: fields.title,
        fromTaskId: fields.fromTaskId,
        toTaskId: fields.toTaskId,
        departmentId: fields.departmentId,
      },
    );
    if (!updated) {
      throw dependencyNotFound(dependencyId);
    }

    await new EventOutboxWriter(this.db).append(
      createDependencyEvent(
        "updated",
        { dependencyId, changes: Object.keys(fields) },
        domainEventMeta(
          clubId,
          actorId,
          "dependency",
          dependencyId,
          correlationId,
        ),
      ),
    );

    return toDependency(updated);
  }

  /**
   * Resolve a waiting/blocked dependency as satisfied. Runs in
   * a transaction so the status change and its outbox event
   * commit atomically.
   */
  async resolve(
    clubId: string,
    actorId: string | undefined,
    dependencyId: string,
    correlationId?: string,
  ) {
    const existing = await this.dependencies.findById(
      clubId,
      dependencyId,
    );
    if (!existing) {
      throw dependencyNotFound(dependencyId);
    }
    if (
      !canResolveDependency(existing.status as DependencyStatus)
    ) {
      throw dependencyInvalidTransition({
        from: existing.status,
        to: "satisfied",
      });
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new DependencyRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, dependencyId, {
        status: "satisfied",
      });
      if (!row) {
        throw dependencyNotFound(dependencyId);
      }

      await outbox.append(
        createDependencyEvent(
          "resolved",
          {
            dependencyId,
            from: existing.status,
            to: "satisfied",
          },
          domainEventMeta(
            clubId,
            actorId,
            "dependency",
            dependencyId,
            correlationId,
          ),
        ),
      );

      return row;
    });

    return toDependency(updated);
  }
}

let instance: DependencyService | null = null;

export async function getDependencyService(): Promise<DependencyService> {
  instance ??= new DependencyService(await getDatabaseClient());
  return instance;
}
