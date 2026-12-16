import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  ProposedActionsRepository,
  toProposedActions,
} from "../repositories/proposed-actions.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import { executeRunAction } from "./rule-engine.ts";
import {
  proposedActionsNotFound,
  proposedActionsInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createProposedActionsEvent, proposedActionsEventNames } from "../events/index.ts";
import {
  PROPOSED_ACTIONS_STATUSES,
  PROPOSED_ACTIONS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface ProposedActionsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateProposedActionsInput {
  title: string;
  runId?: string;
  actionType?: string;
  decidedById?: string;
}

export interface UpdateProposedActionsInput {
  title?: string;
  runId?: string;
  actionType?: string;
  decidedById?: string;
  status?: string;
}


export class ProposedActionsService {
  private readonly repo: ProposedActionsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new ProposedActionsRepository(db);
  }

  async list(clubId: string, query: ProposedActionsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !PROPOSED_ACTIONS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown proposed-actions status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toProposedActions), total, page, limit);
  }

  async get(clubId: string, proposed_actionsId: string) {
    const row = await this.repo.findById(clubId, proposed_actionsId);
    if (!row) {
      throw proposedActionsNotFound(proposed_actionsId);
    }
    return toProposedActions(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateProposedActionsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new ProposedActionsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        title: input.title,
        runId: input.runId,
        actionType: input.actionType,
        decidedById: input.decidedById,
      });

      await outbox.append(
        createProposedActionsEvent(
          "created",
          toProposedActions(row),
          domainEventMeta(clubId, actorId, "proposed_actions", row.id, correlationId),
        ),
      );
      return row;
    });

    return toProposedActions(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    proposed_actionsId: string,
    fields: UpdateProposedActionsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, proposed_actionsId);
    if (!existing) {
      throw proposedActionsNotFound(proposed_actionsId);
    }

    if (fields.status !== undefined) {
      if (!PROPOSED_ACTIONS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown proposed-actions status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          PROPOSED_ACTIONS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw proposedActionsInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new ProposedActionsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, proposed_actionsId, {
        title: fields.title,
        runId: fields.runId,
        actionType: fields.actionType,
        decidedById: fields.decidedById,
        status: fields.status,
      });
      if (!row) {
        throw proposedActionsNotFound(proposed_actionsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "proposed_actions",
        proposed_actionsId,
        correlationId,
      );
      const mapped = toProposedActions(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createProposedActionsEvent(
            fields.status as keyof typeof proposedActionsEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createProposedActionsEvent(
          "updated",
          { proposed_actionsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toProposedActions(updated);
  }
  /** approve -> approved */
  async approve(
    clubId: string,
    actorId: string | undefined,
    proposed_actionsId: string,
    correlationId?: string,
  ) {
    return this.transitionTo(
      clubId,
      actorId,
      proposed_actionsId,
      "approved",
      correlationId,
    );
  }
  /** reject -> rejected */
  async reject(
    clubId: string,
    actorId: string | undefined,
    proposed_actionsId: string,
    correlationId?: string,
  ) {
    return this.transitionTo(
      clubId,
      actorId,
      proposed_actionsId,
      "rejected",
      correlationId,
    );
  }
  private async transitionTo(
    clubId: string,
    actorId: string | undefined,
    proposed_actionsId: string,
    targetStatus: string,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, proposed_actionsId);
    if (!existing) {
      throw proposedActionsNotFound(proposed_actionsId);
    }
    if (
      !isValidTransition(
        PROPOSED_ACTIONS_STATUS_TRANSITIONS,
        existing.status,
        targetStatus,
      )
    ) {
      throw proposedActionsInvalidTransition({
        from: existing.status,
        to: targetStatus,
      });
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new ProposedActionsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, proposed_actionsId, {
        status: targetStatus,
      });
      if (!row) {
        throw proposedActionsNotFound(proposed_actionsId);
      }

      await outbox.append(
        createProposedActionsEvent(
          targetStatus as keyof typeof proposedActionsEventNames,
          toProposedActions(row),
          domainEventMeta(
            clubId,
            actorId,
            "proposed_actions",
            proposed_actionsId,
            correlationId,
          ),
        ),
      );
      return row;
    });

    // An approved automation action executes its allowlisted handler
    // now. Failures land on the workflow run rather than throwing,
    // so the approval itself still stands.
    if (targetStatus === "approved" && updated.run_id && updated.action_type) {
      const payload = (updated.payload ?? {}) as {
        action?: { type?: string; params?: Record<string, unknown> };
        eventName?: string;
      };
      await executeRunAction({
        db: this.db,
        clubId,
        runId: updated.run_id,
        actionType: payload.action?.type ?? updated.action_type ?? undefined,
        params: payload.action?.params,
        refs: { eventName: payload.eventName },
      });
    }

    return toProposedActions(updated);
  }

}

export async function getProposedActionsService(): Promise<ProposedActionsService> {
  return new ProposedActionsService(await getDatabaseClient());
}
