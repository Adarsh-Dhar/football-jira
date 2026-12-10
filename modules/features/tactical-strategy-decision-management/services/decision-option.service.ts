import { getDatabaseClient } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { DecisionRepository } from "../repositories/decision.repository.ts";
import {
  DecisionOptionRepository,
  toDecisionOption,
} from "../repositories/decision-option.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  decisionNotFound,
  decisionOptionNotFound,
  decisionOptionDecisionLocked,
} from "../errors/index.ts";
import { createDecisionOptionEvent } from "../events/index.ts";
import {
  DECISION_FINAL_STATUSES,
  domainEventMeta,
  paginatedResult,
} from "../utils/index.ts";

export interface DecisionOptionListQuery {
  decisionId?: string;
  search?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateDecisionOptionInput {
  decisionId: string;
  option: string;
  rationale?: string;
}

export interface UpdateDecisionOptionInput {
  decisionId?: string;
  option?: string;
  rationale?: string;
}

export class DecisionOptionService {
  private readonly options: DecisionOptionRepository;
  private readonly decisions: DecisionRepository;

  constructor(private readonly db: SqlClient) {
    this.options = new DecisionOptionRepository(db);
    this.decisions = new DecisionRepository(db);
  }

  async list(clubId: string, query: DecisionOptionListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    const { rows, total } = await this.options.list(clubId, {
      decisionId: query.decisionId,
      search: query.search,
      page,
      limit,
    });

    return paginatedResult(rows.map(toDecisionOption), total, page, limit);
  }

  async get(clubId: string, optionId: string) {
    const row = await this.options.findById(clubId, optionId);
    if (!row) {
      throw decisionOptionNotFound(optionId);
    }
    return toDecisionOption(row);
  }

  /**
   * Options are locked once the parent decision leaves
   * 'proposed' - the record of what was considered must be
   * frozen at the point the decision was made.
   */
  private async assertDecisionOpen(
    clubId: string,
    decisionId: string,
  ) {
    const decision = await this.decisions.findById(clubId, decisionId);
    if (!decision) {
      throw decisionNotFound(decisionId);
    }
    if (DECISION_FINAL_STATUSES.includes(decision.status as never)) {
      throw decisionOptionDecisionLocked({
        decisionId,
        status: decision.status,
      });
    }
    return decision;
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateDecisionOptionInput,
    correlationId?: string,
  ) {
    await this.assertDecisionOpen(clubId, input.decisionId);

    const option = await this.options.create({
      clubId,
      decisionId: input.decisionId,
      option: input.option,
      rationale: input.rationale,
    });

    await new EventOutboxWriter(this.db).append(
      createDecisionOptionEvent(
        "created",
        toDecisionOption(option),
        domainEventMeta(clubId, actorId, "decision_option", option.id, correlationId),
      ),
    );

    return toDecisionOption(option);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    optionId: string,
    fields: UpdateDecisionOptionInput,
    correlationId?: string,
  ) {
    const existing = await this.options.findById(clubId, optionId);
    if (!existing) {
      throw decisionOptionNotFound(optionId);
    }

    const targetDecisionId = fields.decisionId ?? existing.decision_id;
    await this.assertDecisionOpen(clubId, targetDecisionId);

    const updated = await this.options.update(clubId, optionId, {
      option: fields.option,
      rationale: fields.rationale,
    });
    if (!updated) {
      throw decisionOptionNotFound(optionId);
    }

    await new EventOutboxWriter(this.db).append(
      createDecisionOptionEvent(
        "updated",
        { optionId, changes: Object.keys(fields) },
        domainEventMeta(clubId, actorId, "decision_option", optionId, correlationId),
      ),
    );

    return toDecisionOption(updated);
  }
}

export async function getDecisionOptionService(): Promise<DecisionOptionService> {
  return new DecisionOptionService(await getDatabaseClient());
}
