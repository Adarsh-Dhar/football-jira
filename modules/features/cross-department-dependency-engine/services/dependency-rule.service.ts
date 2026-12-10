import type { SqlClient } from "../database/index.ts";
import {
  getDatabaseClient,
} from "../database/index.ts";
import {
  dependencyRuleInvalidTransition,
  dependencyRuleNotFound,
  dependencyRuleUnknownEventType,
} from "../errors/index.ts";
import {
  DEPENDENCY_RULE_STATUSES,
  type DependencyRuleStatus,
} from "../types/index.ts";
import { canTransitionDependencyRule } from "../utils/index.ts";
import { createDependencyRuleEvent } from "../events/index.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  DependencyRuleRepository,
  toDependencyRule,
} from "../repositories/dependency-rule.repository.ts";
import { EventTypeRepository } from "../repositories/event-type.repository.ts";
import { domainEventMeta } from "./domain-events.ts";

export interface DependencyRuleListQuery {
  status?: string;
  eventTypeId?: string;
  departmentId?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateDependencyRuleInput {
  title: string;
  eventTypeId?: string;
  departmentId?: string;
  taskTemplate?: string;
}

export interface UpdateDependencyRuleInput {
  title?: string;
  eventTypeId?: string;
  departmentId?: string;
  taskTemplate?: string;
  status?: string;
}

function assertStatus(status: string): DependencyRuleStatus {
  if (
    !DEPENDENCY_RULE_STATUSES.includes(
      status as DependencyRuleStatus,
    )
  ) {
    throw dependencyRuleInvalidTransition({ status });
  }
  return status as DependencyRuleStatus;
}

export class DependencyRuleService {
  private readonly rules: DependencyRuleRepository;
  private readonly eventTypes: EventTypeRepository;

  constructor(private readonly db: SqlClient) {
    this.rules = new DependencyRuleRepository(db);
    this.eventTypes = new EventTypeRepository(db);
  }

  private async assertEventTypeExists(
    clubId: string,
    eventTypeId: string,
  ): Promise<void> {
    const eventType = await this.eventTypes.findById(
      clubId,
      eventTypeId,
    );
    if (!eventType) {
      throw dependencyRuleUnknownEventType(eventTypeId);
    }
  }

  async list(clubId: string, query: DependencyRuleListQuery) {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 25;

    const { rows, total } = await this.rules.list(clubId, {
      status: query.status,
      eventTypeId: query.eventTypeId,
      departmentId: query.departmentId,
      page,
      limit: pageSize,
    });

    return {
      data: rows.map(toDependencyRule),
      meta: { total, page, pageSize },
    };
  }

  async get(clubId: string, ruleId: string) {
    const row = await this.rules.findById(clubId, ruleId);
    if (!row) {
      throw dependencyRuleNotFound(ruleId);
    }
    return toDependencyRule(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateDependencyRuleInput,
    correlationId?: string,
  ) {
    if (input.eventTypeId) {
      await this.assertEventTypeExists(clubId, input.eventTypeId);
    }

    const row = await this.rules.create({
      clubId,
      title: input.title,
      eventTypeId: input.eventTypeId,
      departmentId: input.departmentId,
      taskTemplate: input.taskTemplate,
    });

    await new EventOutboxWriter(this.db).append(
      createDependencyRuleEvent(
        "created",
        toDependencyRule(row),
        domainEventMeta(
          clubId,
          actorId,
          "dependency_rule",
          row.id,
          correlationId,
        ),
      ),
    );

    return toDependencyRule(row);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    ruleId: string,
    fields: UpdateDependencyRuleInput,
    correlationId?: string,
  ) {
    const existing = await this.rules.findById(clubId, ruleId);
    if (!existing) {
      throw dependencyRuleNotFound(ruleId);
    }

    if (fields.eventTypeId) {
      await this.assertEventTypeExists(clubId, fields.eventTypeId);
    }

    const fromStatus = existing.status as DependencyRuleStatus;
    const statusChanged =
      fields.status !== undefined &&
      fields.status !== existing.status;

    if (statusChanged) {
      const toStatus = assertStatus(fields.status as string);
      if (!canTransitionDependencyRule(fromStatus, toStatus)) {
        throw dependencyRuleInvalidTransition({
          from: fromStatus,
          to: toStatus,
        });
      }
    }

    const updated = await this.rules.update(
      clubId,
      ruleId,
      {
        title: fields.title,
        eventTypeId: fields.eventTypeId,
        departmentId: fields.departmentId,
        taskTemplate: fields.taskTemplate,
        status: fields.status,
      },
    );
    if (!updated) {
      throw dependencyRuleNotFound(ruleId);
    }

    const meta = domainEventMeta(
      clubId,
      actorId,
      "dependency_rule",
      ruleId,
      correlationId,
    );

    const eventKey = statusChanged
      ? fields.status === "active"
        ? "activated"
        : fields.status === "retired"
          ? "retired"
          : "updated"
      : "updated";

    await new EventOutboxWriter(this.db).append(
      createDependencyRuleEvent(
        eventKey as "activated" | "retired" | "updated",
        statusChanged
          ? {
              ruleId,
              from: fromStatus,
              to: fields.status,
            }
          : { ruleId, changes: Object.keys(fields) },
        meta,
      ),
    );

    return toDependencyRule(updated);
  }
}

let instance: DependencyRuleService | null = null;

export async function getDependencyRuleService(): Promise<DependencyRuleService> {
  instance ??= new DependencyRuleService(
    await getDatabaseClient(),
  );
  return instance;
}
