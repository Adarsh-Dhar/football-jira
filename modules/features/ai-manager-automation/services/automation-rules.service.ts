import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  AutomationRulesRepository,
  toAutomationRules,
} from "../repositories/automation-rules.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  automationRulesNotFound,
  automationRulesInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createAutomationRulesEvent, automationRulesEventNames } from "../events/index.ts";
import {
  AUTOMATION_RULES_STATUSES,
  AUTOMATION_RULES_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";
import {
  assertRuleDefinitionValid,
  parseAndValidateDefinition,
} from "./rule-definition.ts";

export interface AutomationRulesListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateAutomationRulesInput {
  title: string;
  triggerEvent: string;
  definition?: string;
}

export interface UpdateAutomationRulesInput {
  title?: string;
  triggerEvent?: string;
  definition?: string;
  status?: string;
}


export class AutomationRulesService {
  private readonly repo: AutomationRulesRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new AutomationRulesRepository(db);
  }

  async list(clubId: string, query: AutomationRulesListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !AUTOMATION_RULES_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown automation-rules status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toAutomationRules), total, page, limit);
  }

  async get(clubId: string, automation_rulesId: string) {
    const row = await this.repo.findById(clubId, automation_rulesId);
    if (!row) {
      throw automationRulesNotFound(automation_rulesId);
    }
    return toAutomationRules(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateAutomationRulesInput,
    correlationId?: string,
  ) {
    // Reject malformed definitions and unsupported action types
    // before anything is persisted.
    assertRuleDefinitionValid({
      triggerEvent: input.triggerEvent,
      definition: input.definition,
    });
    parseAndValidateDefinition(input.definition);

    const record = await withTransaction(this.db, async (tx) => {
      const repo = new AutomationRulesRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        title: input.title,
        triggerEvent: input.triggerEvent,
        definition: input.definition,
      });

      await outbox.append(
        createAutomationRulesEvent(
          "created",
          toAutomationRules(row),
          domainEventMeta(clubId, actorId, "automation_rules", row.id, correlationId),
        ),
      );
      return row;
    });

    return toAutomationRules(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    automation_rulesId: string,
    fields: UpdateAutomationRulesInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, automation_rulesId);
    if (!existing) {
      throw automationRulesNotFound(automation_rulesId);
    }

    if (fields.status !== undefined) {
      if (!AUTOMATION_RULES_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown automation-rules status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          AUTOMATION_RULES_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw automationRulesInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }

    // Validate whichever definition fields are being written, and
    // re-validate the effective stored values whenever the rule is
    // being promoted so legacy malformed rows cannot go live.
    if (fields.triggerEvent !== undefined || fields.definition !== undefined) {
      assertRuleDefinitionValid({
        triggerEvent: fields.triggerEvent ?? existing.trigger_event,
        definition: fields.definition ?? existing.definition,
      });
    }
    if (
      fields.status !== undefined &&
      (fields.status === "approved" || fields.status === "enabled")
    ) {
      assertRuleDefinitionValid({
        triggerEvent: existing.trigger_event,
        definition: existing.definition,
      });
    }
    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new AutomationRulesRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, automation_rulesId, {
        title: fields.title,
        triggerEvent: fields.triggerEvent,
        definition: fields.definition,
        status: fields.status,
      });
      if (!row) {
        throw automationRulesNotFound(automation_rulesId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "automation_rules",
        automation_rulesId,
        correlationId,
      );
      const mapped = toAutomationRules(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createAutomationRulesEvent(
            fields.status as keyof typeof automationRulesEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createAutomationRulesEvent(
          "updated",
          { automation_rulesId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toAutomationRules(updated);
  }
  /** approve -> approved */
  async approve(
    clubId: string,
    actorId: string | undefined,
    automation_rulesId: string,
    correlationId?: string,
  ) {
    return this.transitionTo(
      clubId,
      actorId,
      automation_rulesId,
      "approved",
      correlationId,
    );
  }
  private async transitionTo(
    clubId: string,
    actorId: string | undefined,
    automation_rulesId: string,
    targetStatus: string,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, automation_rulesId);
    if (!existing) {
      throw automationRulesNotFound(automation_rulesId);
    }
    if (
      !isValidTransition(
        AUTOMATION_RULES_STATUS_TRANSITIONS,
        existing.status,
        targetStatus,
      )
    ) {
      throw automationRulesInvalidTransition({
        from: existing.status,
        to: targetStatus,
      });
    }

    // A rule may only be approved or enabled once its stored
    // trigger and definition validate; this also catches legacy
    // rows written before definition validation existed.
    if (targetStatus === "approved" || targetStatus === "enabled") {
      assertRuleDefinitionValid({
        triggerEvent: existing.trigger_event,
        definition: existing.definition,
      });
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new AutomationRulesRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, automation_rulesId, {
        status: targetStatus,
      });
      if (!row) {
        throw automationRulesNotFound(automation_rulesId);
      }

      await outbox.append(
        createAutomationRulesEvent(
          targetStatus as keyof typeof automationRulesEventNames,
          toAutomationRules(row),
          domainEventMeta(
            clubId,
            actorId,
            "automation_rules",
            automation_rulesId,
            correlationId,
          ),
        ),
      );
      return row;
    });

    return toAutomationRules(updated);
  }

}

export async function getAutomationRulesService(): Promise<AutomationRulesService> {
  return new AutomationRulesService(await getDatabaseClient());
}
