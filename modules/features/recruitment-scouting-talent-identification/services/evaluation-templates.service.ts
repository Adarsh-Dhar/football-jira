import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { hasPermission } from "../../../shared/permissions/index.ts";
import {
  EvaluationTemplatesRepository,
  toEvaluationAttribute,
  toEvaluationTemplate,
  type AttributeInput,
} from "../repositories/evaluation-templates.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  accessDenied,
  invalidInput,
} from "../errors/index.ts";
import { createDomainEvent } from "../events/event.types.ts";
import { Permission } from "../policies/permissions.ts";
import { domainEventMeta, paginatedResult } from "../utils/index.ts";
import type { ScoutingCaller } from "./scouting-assignments.service.ts";

export interface EvaluationTemplatesListQuery {
  positionKey?: string;
  activeOnly?: boolean;
  page?: number;
  pageSize?: number;
}

export interface CreateEvaluationTemplateInput {
  positionKey: string;
  name: string;
  description?: string;
  attributes: AttributeInput[];
}

export interface UpdateEvaluationTemplateInput {
  name?: string;
  description?: string | null;
  isActive?: boolean;
  attributes?: AttributeInput[];
}

function canManage(caller?: ScoutingCaller): boolean {
  if (!caller) return true;
  return hasPermission(
    caller.permissions ?? [],
    Permission.EvaluationTemplatesManage,
  );
}

function assertManager(caller?: ScoutingCaller) {
  if (!canManage(caller)) {
    throw accessDenied(
      "Only administrators and head scouts can manage evaluation templates",
    );
  }
}

function validateAttributes(attributes: AttributeInput[]) {
  const keys = new Set<string>();
  for (const attribute of attributes) {
    if (keys.has(attribute.key)) {
      throw invalidInput(
        `Duplicate attribute key: ${attribute.key}`,
      );
    }
    keys.add(attribute.key);
    if (attribute.weight !== undefined && (attribute.weight < 0 || attribute.weight > 10)) {
      throw invalidInput(
        `Attribute ${attribute.key} weight must be between 0 and 10`,
      );
    }
  }
  const required = attributes.filter((a) => a.required);
  if (required.length === 0) {
    throw invalidInput(
      "At least one attribute must be marked required",
    );
  }
}

export class EvaluationTemplatesService {
  private readonly repo: EvaluationTemplatesRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new EvaluationTemplatesRepository(db);
  }

  /** Seed defaults for the club on first access (idempotent). */
  private async ensureSeeded(clubId: string) {
    await this.repo.ensureSeeded(clubId);
  }

  async list(
    clubId: string,
    query: EvaluationTemplatesListQuery,
    caller?: ScoutingCaller,
  ) {
    await this.ensureSeeded(clubId);
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;
    const { rows, total } = await this.repo.list(clubId, {
      positionKey: query.positionKey,
      activeOnly: query.activeOnly ?? true,
      page,
      limit,
    });
    return paginatedResult(
      rows.map((row) => ({
        ...toEvaluationTemplate(row),
        attributeCount: undefined,
      })),
      total,
      page,
      limit,
    );
  }

  async get(
    clubId: string,
    templateId: string,
    caller?: ScoutingCaller,
  ) {
    await this.ensureSeeded(clubId);
    const row = await this.repo.findById(clubId, templateId);
    if (!row) {
      throw invalidInput("Evaluation template not found");
    }
    const attributes = await this.repo.listAttributes(clubId, templateId);
    return {
      ...toEvaluationTemplate(row),
      attributes: attributes.map(toEvaluationAttribute),
    };
  }

  /** Active template matching a player's free-text position. */
  async resolveForPosition(
    clubId: string,
    position: string | null | undefined,
  ) {
    await this.ensureSeeded(clubId);
    const row = await this.repo.resolveForPosition(clubId, position);
    if (!row) return null;
    const attributes = await this.repo.listAttributes(clubId, row.id);
    return {
      ...toEvaluationTemplate(row),
      attributes: attributes.map(toEvaluationAttribute),
    };
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateEvaluationTemplateInput,
    caller?: ScoutingCaller,
  ) {
    assertManager(caller);
    await this.ensureSeeded(clubId);
    validateAttributes(input.attributes);

    const { template, attributes } = await withTransaction(
      this.db,
      async (tx) => {
        const repo = new EvaluationTemplatesRepository(tx);
        const result = await repo.create({
          clubId,
          positionKey: input.positionKey,
          name: input.name,
          description: input.description,
          createdBy: actorId,
          attributes: input.attributes,
        });
        await new EventOutboxWriter(tx).append(
          createDomainEvent(
            "recruit.evaluation_templates.created",
            {
              templateId: result.template.id,
              positionKey: result.template.position_key,
              version: result.template.version,
            },
            domainEventMeta(
              clubId,
              actorId,
              "recruit_scout_evaluation_templates",
              result.template.id,
            ),
          ),
        );
        return result;
      },
    );

    return {
      ...toEvaluationTemplate(template),
      attributes: attributes.map(toEvaluationAttribute),
    };
  }

  async update(
    clubId: string,
    templateId: string,
    input: UpdateEvaluationTemplateInput,
    caller?: ScoutingCaller,
  ) {
    assertManager(caller);
    if (input.attributes) {
      validateAttributes(input.attributes);
    }

    const result = await withTransaction(this.db, async (tx) => {
      const repo = new EvaluationTemplatesRepository(tx);
      const updated = await repo.update(clubId, templateId, {
        name: input.name,
        description: input.description ?? undefined,
        isActive: input.isActive,
        attributes: input.attributes,
      });
      if (!updated) {
        throw invalidInput("Evaluation template not found");
      }
      await new EventOutboxWriter(tx).append(
        createDomainEvent(
          "recruit.evaluation_templates.updated",
          { templateId, changes: Object.keys(input) },
          domainEventMeta(
            clubId,
            undefined,
            "recruit_scout_evaluation_templates",
            templateId,
          ),
        ),
      );
      return updated;
    });

    return {
      ...toEvaluationTemplate(result.template),
      attributes: result.attributes.map(toEvaluationAttribute),
    };
  }

  async activate(
    clubId: string,
    templateId: string,
    caller?: ScoutingCaller,
  ) {
    assertManager(caller);
    const row = await this.repo.activate(clubId, templateId);
    if (!row) {
      throw invalidInput("Evaluation template not found");
    }
    await new EventOutboxWriter(this.db).append(
      createDomainEvent(
        "recruit.evaluation_templates.activated",
        { templateId, positionKey: row.position_key, version: row.version },
        domainEventMeta(
          clubId,
          undefined,
          "recruit_scout_evaluation_templates",
          templateId,
        ),
      ),
    );
    const attributes = await this.repo.listAttributes(clubId, templateId);
    return {
      ...toEvaluationTemplate(row),
      attributes: attributes.map(toEvaluationAttribute),
    };
  }
}

export async function getEvaluationTemplatesService(): Promise<EvaluationTemplatesService> {
  return new EvaluationTemplatesService(await getDatabaseClient());
}
