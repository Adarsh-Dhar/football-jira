import { randomUUID } from "node:crypto";

import { getDatabaseClient } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  ruleInvalidStatus,
  ruleNotFound,
} from "../errors/index.ts";
import { createRuleEvent } from "../events/index.ts";
import {
  RuleRepository,
  toRule,
} from "../repositories/index.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import type {
  PagedResult,
  RuleStatus,
} from "../types/index.ts";
import { paged } from "../types/index.ts";

const RULE_TRANSITIONS: Record<RuleStatus, RuleStatus[]> = {
  active: ["disabled"],
  disabled: ["active"],
};

export function canTransitionRule(
  from: string,
  to: string,
): boolean {
  return (
    RULE_TRANSITIONS[from as RuleStatus]?.includes(
      to as RuleStatus,
    ) ?? false
  );
}

export interface RuleListQuery {
  status?: string;
  triggerEvent?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateRuleInput {
  name: string;
  triggerEvent: string;
  condition?: Record<string, unknown>;
  actions?: Record<string, unknown>;
}

export class RuleService {
  private readonly rules: RuleRepository;
  private readonly outbox: EventOutboxWriter;

  constructor(private readonly db: SqlClient) {
    this.rules = new RuleRepository(db);
    this.outbox = new EventOutboxWriter(db);
  }

  async list(
    clubId: string,
    query: RuleListQuery,
  ): Promise<PagedResult<ReturnType<typeof toRule>>> {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;
    const { rows, total } = await this.rules.list(clubId, {
      status: query.status,
      triggerEvent: query.triggerEvent,
      page,
      limit,
    });
    return paged(rows.map(toRule), total, page, limit);
  }

  async get(clubId: string, ruleId: string) {
    const row = await this.rules.findById(clubId, ruleId);
    if (!row) {
      throw ruleNotFound(ruleId);
    }
    return toRule(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateRuleInput,
  ) {
    const rule = await this.rules.create({
      clubId,
      name: input.name,
      triggerEvent: input.triggerEvent,
      condition: input.condition,
      actions: input.actions,
    });

    await this.outbox.append(
      createRuleEvent(
        "created",
        {
          ruleId: rule.id,
          name: rule.name,
          triggerEvent: rule.trigger_event,
        },
        {
          clubId,
          aggregateType: "rule",
          aggregateId: rule.id,
          correlationId: randomUUID(),
          actorId,
        },
      ),
    );

    return toRule(rule);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    ruleId: string,
    input: Partial<CreateRuleInput> & { status?: RuleStatus },
  ) {
    const current = await this.rules.findById(clubId, ruleId);
    if (!current) {
      throw ruleNotFound(ruleId);
    }

    if (
      input.status !== undefined &&
      input.status !== current.status &&
      !canTransitionRule(current.status, input.status)
    ) {
      throw ruleInvalidStatus(current.status, input.status);
    }

    const updated = await this.rules.update(clubId, ruleId, {
      name: input.name,
      triggerEvent: input.triggerEvent,
      condition: input.condition,
      actions: input.actions,
      status: input.status,
    });

    if (!updated) {
      throw ruleNotFound(ruleId);
    }

    const key =
      input.status === "active" && current.status !== "active"
        ? ("activated" as const)
        : input.status === "disabled" &&
            current.status !== "disabled"
          ? ("disabled" as const)
          : ("updated" as const);

    await this.outbox.append(
      createRuleEvent(
        key,
        {
          ruleId: updated.id,
          name: updated.name,
          triggerEvent: updated.trigger_event,
          status: updated.status,
        },
        {
          clubId,
          aggregateType: "rule",
          aggregateId: updated.id,
          correlationId: randomUUID(),
          actorId,
        },
      ),
    );

    return toRule(updated);
  }

  /** Approval endpoint: activates the rule. */
  async approve(
    clubId: string,
    actorId: string | undefined,
    ruleId: string,
  ) {
    const current = await this.rules.findById(clubId, ruleId);
    if (!current) {
      throw ruleNotFound(ruleId);
    }
    if (current.status === "active") {
      return toRule(current);
    }
    const updated = await this.update(clubId, actorId, ruleId, {
      status: "active",
    });

    await this.outbox.append(
      createRuleEvent(
        "approved",
        {
          ruleId: updated.id,
          name: updated.name,
          triggerEvent: updated.triggerEvent,
        },
        {
          clubId,
          aggregateType: "rule",
          aggregateId: updated.id,
          correlationId: randomUUID(),
          actorId,
        },
      ),
    );

    return updated;
  }

  /** Rejection endpoint: disables the rule. */
  async reject(
    clubId: string,
    actorId: string | undefined,
    ruleId: string,
  ) {
    const current = await this.rules.findById(clubId, ruleId);
    if (!current) {
      throw ruleNotFound(ruleId);
    }
    if (current.status === "disabled") {
      return toRule(current);
    }
    const updated = await this.update(clubId, actorId, ruleId, {
      status: "disabled",
    });

    await this.outbox.append(
      createRuleEvent(
        "rejected",
        {
          ruleId: updated.id,
          name: updated.name,
          triggerEvent: updated.triggerEvent,
        },
        {
          clubId,
          aggregateType: "rule",
          aggregateId: updated.id,
          correlationId: randomUUID(),
          actorId,
        },
      ),
    );

    return updated;
  }
}

export async function getRuleService(): Promise<RuleService> {
  return new RuleService(await getDatabaseClient());
}
