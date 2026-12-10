import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  DecisionRepository,
  toDecision,
} from "../repositories/decision.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  decisionNotFound,
  decisionInvalidTransition,
  decisionNotEditable,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createDecisionEvent } from "../events/index.ts";
import {
  DECISION_STATUSES,
  DECISION_STATUS_TRANSITIONS,
  DECISION_FINAL_STATUSES,
  domainEventMeta,
  isValidTransition,
  nowIso,
  paginatedResult,
} from "../utils/index.ts";

export interface DecisionListQuery {
  status?: string;
  search?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateDecisionInput {
  title: string;
  context?: string;
  decidedOn?: string;
  decisionMakerId?: string;
}

export interface UpdateDecisionInput {
  title?: string;
  context?: string;
  decidedOn?: string;
  decisionMakerId?: string;
}

export class DecisionService {
  private readonly decisions: DecisionRepository;

  constructor(private readonly db: SqlClient) {
    this.decisions = new DecisionRepository(db);
  }

  async list(clubId: string, query: DecisionListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !DECISION_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown decision status: ${query.status}`);
    }

    const { rows, total } = await this.decisions.list(clubId, {
      status: query.status,
      search: query.search,
      page,
      limit,
    });

    return paginatedResult(rows.map(toDecision), total, page, limit);
  }

  async get(clubId: string, decisionId: string) {
    const row = await this.decisions.findById(clubId, decisionId);
    if (!row) {
      throw decisionNotFound(decisionId);
    }
    return toDecision(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateDecisionInput,
    correlationId?: string,
  ) {
    const decision = await withTransaction(this.db, async (tx) => {
      const repo = new DecisionRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        title: input.title,
        context: input.context,
        decidedOn: input.decidedOn,
        decisionMakerId: input.decisionMakerId,
      });

      await outbox.append(
        createDecisionEvent(
          "created",
          toDecision(row),
          domainEventMeta(clubId, actorId, "decision", row.id, correlationId),
        ),
      );
      return row;
    });

    return toDecision(decision);
  }

  /**
   * Decisions are auditable and versioned: once a decision
   * leaves 'proposed' it is immutable - corrections require a
   * new decision that supersedes it.
   */
  async update(
    clubId: string,
    actorId: string | undefined,
    decisionId: string,
    fields: UpdateDecisionInput,
    correlationId?: string,
  ) {
    const existing = await this.decisions.findById(clubId, decisionId);
    if (!existing) {
      throw decisionNotFound(decisionId);
    }
    if (DECISION_FINAL_STATUSES.includes(existing.status as never)) {
      throw decisionNotEditable({
        decisionId,
        status: existing.status,
      });
    }

    const updated = await this.decisions.update(clubId, decisionId, {
      title: fields.title,
      context: fields.context,
      decidedOn: fields.decidedOn,
      decisionMakerId: fields.decisionMakerId,
    });
    if (!updated) {
      throw decisionNotFound(decisionId);
    }

    await new EventOutboxWriter(this.db).append(
      createDecisionEvent(
        "updated",
        { decisionId, changes: Object.keys(fields) },
        domainEventMeta(clubId, actorId, "decision", decisionId, correlationId),
      ),
    );

    return toDecision(updated);
  }

  /** Approve a proposed decision (proposed -> approved). */
  async approve(
    clubId: string,
    actorId: string | undefined,
    decisionId: string,
    correlationId?: string,
  ) {
    return this.transition(
      clubId,
      actorId,
      decisionId,
      "approved",
      "approved",
      correlationId,
    );
  }

  /** Reject a proposed decision (proposed -> rejected). */
  async reject(
    clubId: string,
    actorId: string | undefined,
    decisionId: string,
    correlationId?: string,
  ) {
    return this.transition(
      clubId,
      actorId,
      decisionId,
      "rejected",
      "rejected",
      correlationId,
    );
  }

  private async transition(
    clubId: string,
    actorId: string | undefined,
    decisionId: string,
    targetStatus: "approved" | "rejected",
    eventKey: "approved" | "rejected",
    correlationId?: string,
  ) {
    const existing = await this.decisions.findById(clubId, decisionId);
    if (!existing) {
      throw decisionNotFound(decisionId);
    }
    if (
      !isValidTransition(
        DECISION_STATUS_TRANSITIONS,
        existing.status,
        targetStatus,
      )
    ) {
      throw decisionInvalidTransition({
        from: existing.status,
        to: targetStatus,
      });
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new DecisionRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, decisionId, {
        status: targetStatus,
        // Record who decided and when, if not already set.
        decidedOn:
          existing.decided_on == null
            ? nowIso().slice(0, 10)
            : existing.decided_on instanceof Date
              ? existing.decided_on.toISOString().slice(0, 10)
              : existing.decided_on,
        decisionMakerId: existing.decision_maker_id ?? actorId ?? null,
      });
      if (!row) {
        throw decisionNotFound(decisionId);
      }

      await outbox.append(
        createDecisionEvent(
          eventKey,
          toDecision(row),
          domainEventMeta(
            clubId,
            actorId,
            "decision",
            decisionId,
            correlationId,
          ),
        ),
      );
      return row;
    });

    return toDecision(updated);
  }
}

export async function getDecisionService(): Promise<DecisionService> {
  return new DecisionService(await getDatabaseClient());
}
