import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  RetirementTransitionRepository,
  toRetirementTransition,
} from "../repositories/retirement-transition.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  retirementTransitionNotFound,
  retirementTransitionInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createRetirementTransitionEvent, retirementTransitionEventNames } from "../events/index.ts";
import {
  RETIREMENT_TRANSITION_STATUSES,
  RETIREMENT_TRANSITION_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface RetirementTransitionListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateRetirementTransitionInput {
  playerId: string;
  planRef?: string;
}

export interface UpdateRetirementTransitionInput {
  playerId?: string;
  planRef?: string;
  status?: string;
}


export class RetirementTransitionService {
  private readonly repo: RetirementTransitionRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new RetirementTransitionRepository(db);
  }

  async list(clubId: string, query: RetirementTransitionListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !RETIREMENT_TRANSITION_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown retirement-transition status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toRetirementTransition), total, page, limit);
  }

  async get(clubId: string, retirement_transitionId: string) {
    const row = await this.repo.findById(clubId, retirement_transitionId);
    if (!row) {
      throw retirementTransitionNotFound(retirement_transitionId);
    }
    return toRetirementTransition(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateRetirementTransitionInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new RetirementTransitionRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        playerId: input.playerId,
        planRef: input.planRef,
      });

      await outbox.append(
        createRetirementTransitionEvent(
          "created",
          toRetirementTransition(row),
          domainEventMeta(clubId, actorId, "retirement_transition", row.id, correlationId),
        ),
      );
      return row;
    });

    return toRetirementTransition(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    retirement_transitionId: string,
    fields: UpdateRetirementTransitionInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, retirement_transitionId);
    if (!existing) {
      throw retirementTransitionNotFound(retirement_transitionId);
    }

    if (fields.status !== undefined) {
      if (!RETIREMENT_TRANSITION_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown retirement-transition status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          RETIREMENT_TRANSITION_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw retirementTransitionInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new RetirementTransitionRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, retirement_transitionId, {
        playerId: fields.playerId,
        planRef: fields.planRef,
        status: fields.status,
      });
      if (!row) {
        throw retirementTransitionNotFound(retirement_transitionId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "retirement_transition",
        retirement_transitionId,
        correlationId,
      );
      const mapped = toRetirementTransition(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createRetirementTransitionEvent(
            fields.status as keyof typeof retirementTransitionEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createRetirementTransitionEvent(
          "updated",
          { retirement_transitionId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toRetirementTransition(updated);
  }

}

export async function getRetirementTransitionService(): Promise<RetirementTransitionService> {
  return new RetirementTransitionService(await getDatabaseClient());
}
