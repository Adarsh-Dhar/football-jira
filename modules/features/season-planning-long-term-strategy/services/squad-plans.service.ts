import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  SquadPlansRepository,
  toSquadPlans,
} from "../repositories/squad-plans.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  squadPlansNotFound,
  squadPlansInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createSquadPlansEvent, squadPlansEventNames } from "../events/index.ts";
import {
  SQUAD_PLANS_STATUSES,
  SQUAD_PLANS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface SquadPlansListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateSquadPlansInput {
  title: string;
  seasonId?: string;
  position?: string;
  notes?: string;
}

export interface UpdateSquadPlansInput {
  title?: string;
  seasonId?: string;
  position?: string;
  notes?: string;
  status?: string;
}


export class SquadPlansService {
  private readonly repo: SquadPlansRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new SquadPlansRepository(db);
  }

  async list(clubId: string, query: SquadPlansListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !SQUAD_PLANS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown squad-plans status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toSquadPlans), total, page, limit);
  }

  async get(clubId: string, squad_plansId: string) {
    const row = await this.repo.findById(clubId, squad_plansId);
    if (!row) {
      throw squadPlansNotFound(squad_plansId);
    }
    return toSquadPlans(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateSquadPlansInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new SquadPlansRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        title: input.title,
        seasonId: input.seasonId,
        position: input.position,
        notes: input.notes,
      });

      await outbox.append(
        createSquadPlansEvent(
          "created",
          toSquadPlans(row),
          domainEventMeta(clubId, actorId, "squad_plans", row.id, correlationId),
        ),
      );
      return row;
    });

    return toSquadPlans(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    squad_plansId: string,
    fields: UpdateSquadPlansInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, squad_plansId);
    if (!existing) {
      throw squadPlansNotFound(squad_plansId);
    }

    if (fields.status !== undefined) {
      if (!SQUAD_PLANS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown squad-plans status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          SQUAD_PLANS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw squadPlansInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new SquadPlansRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, squad_plansId, {
        title: fields.title,
        seasonId: fields.seasonId,
        position: fields.position,
        notes: fields.notes,
        status: fields.status,
      });
      if (!row) {
        throw squadPlansNotFound(squad_plansId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "squad_plans",
        squad_plansId,
        correlationId,
      );
      const mapped = toSquadPlans(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createSquadPlansEvent(
            fields.status as keyof typeof squadPlansEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createSquadPlansEvent(
          "updated",
          { squad_plansId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toSquadPlans(updated);
  }
  /** approve -> approved */
  async approve(
    clubId: string,
    actorId: string | undefined,
    squad_plansId: string,
    correlationId?: string,
  ) {
    return this.transitionTo(
      clubId,
      actorId,
      squad_plansId,
      "approved",
      correlationId,
    );
  }
  private async transitionTo(
    clubId: string,
    actorId: string | undefined,
    squad_plansId: string,
    targetStatus: string,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, squad_plansId);
    if (!existing) {
      throw squadPlansNotFound(squad_plansId);
    }
    if (
      !isValidTransition(
        SQUAD_PLANS_STATUS_TRANSITIONS,
        existing.status,
        targetStatus,
      )
    ) {
      throw squadPlansInvalidTransition({
        from: existing.status,
        to: targetStatus,
      });
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new SquadPlansRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, squad_plansId, {
        status: targetStatus,
      });
      if (!row) {
        throw squadPlansNotFound(squad_plansId);
      }

      await outbox.append(
        createSquadPlansEvent(
          targetStatus as keyof typeof squadPlansEventNames,
          toSquadPlans(row),
          domainEventMeta(
            clubId,
            actorId,
            "squad_plans",
            squad_plansId,
            correlationId,
          ),
        ),
      );
      return row;
    });

    return toSquadPlans(updated);
  }

}

export async function getSquadPlansService(): Promise<SquadPlansService> {
  return new SquadPlansService(await getDatabaseClient());
}
