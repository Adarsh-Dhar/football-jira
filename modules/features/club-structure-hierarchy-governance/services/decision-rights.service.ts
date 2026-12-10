import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  DecisionRightsRepository,
  toDecisionRights,
} from "../repositories/decision-rights.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  decisionRightsNotFound,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createDecisionRightsEvent, decisionRightsEventNames } from "../events/index.ts";
import {
  domainEventMeta,
  paginatedResult,
} from "../utils/index.ts";

export interface DecisionRightsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateDecisionRightsInput {
  decisionType: string;
  roleId: string;
  approvalLevel?: number;
  limitAmount?: number;
}

export interface UpdateDecisionRightsInput {
  decisionType?: string;
  roleId?: string;
  approvalLevel?: number;
  limitAmount?: number;
}


export class DecisionRightsService {
  private readonly repo: DecisionRightsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new DecisionRightsRepository(db);
  }

  async list(clubId: string, query: DecisionRightsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;


    const { rows, total } = await this.repo.list(clubId, {
      page,
      limit,
    });

    return paginatedResult(rows.map(toDecisionRights), total, page, limit);
  }

  async get(clubId: string, decision_rightsId: string) {
    const row = await this.repo.findById(clubId, decision_rightsId);
    if (!row) {
      throw decisionRightsNotFound(decision_rightsId);
    }
    return toDecisionRights(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateDecisionRightsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new DecisionRightsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        decisionType: input.decisionType,
        roleId: input.roleId,
        approvalLevel: input.approvalLevel,
        limitAmount: input.limitAmount,
      });

      await outbox.append(
        createDecisionRightsEvent(
          "created",
          toDecisionRights(row),
          domainEventMeta(clubId, actorId, "decision_rights", row.id, correlationId),
        ),
      );
      return row;
    });

    return toDecisionRights(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    decision_rightsId: string,
    fields: UpdateDecisionRightsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, decision_rightsId);
    if (!existing) {
      throw decisionRightsNotFound(decision_rightsId);
    }



    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new DecisionRightsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, decision_rightsId, {
        decisionType: fields.decisionType,
        roleId: fields.roleId,
        approvalLevel: fields.approvalLevel,
        limitAmount: fields.limitAmount,
      });
      if (!row) {
        throw decisionRightsNotFound(decision_rightsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "decision_rights",
        decision_rightsId,
        correlationId,
      );
      const mapped = toDecisionRights(row);



      await outbox.append(
        createDecisionRightsEvent(
          "updated",
          { decision_rightsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toDecisionRights(updated);
  }

}

export async function getDecisionRightsService(): Promise<DecisionRightsService> {
  return new DecisionRightsService(await getDatabaseClient());
}
