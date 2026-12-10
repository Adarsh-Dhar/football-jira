import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  SocialBudgetsRepository,
  toSocialBudgets,
} from "../repositories/social-budgets.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  socialBudgetsNotFound,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createSocialBudgetsEvent, socialBudgetsEventNames } from "../events/index.ts";
import {
  domainEventMeta,
  paginatedResult,
} from "../utils/index.ts";

export interface SocialBudgetsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateSocialBudgetsInput {
  season: string;
  amount: number;
  currency?: string;
}

export interface UpdateSocialBudgetsInput {
  season?: string;
  amount?: number;
  currency?: string;
}


export class SocialBudgetsService {
  private readonly repo: SocialBudgetsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new SocialBudgetsRepository(db);
  }

  async list(clubId: string, query: SocialBudgetsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;


    const { rows, total } = await this.repo.list(clubId, {
      page,
      limit,
    });

    return paginatedResult(rows.map(toSocialBudgets), total, page, limit);
  }

  async get(clubId: string, social_budgetsId: string) {
    const row = await this.repo.findById(clubId, social_budgetsId);
    if (!row) {
      throw socialBudgetsNotFound(social_budgetsId);
    }
    return toSocialBudgets(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateSocialBudgetsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new SocialBudgetsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        season: input.season,
        amount: input.amount,
        currency: input.currency,
      });

      await outbox.append(
        createSocialBudgetsEvent(
          "created",
          toSocialBudgets(row),
          domainEventMeta(clubId, actorId, "social_budgets", row.id, correlationId),
        ),
      );
      return row;
    });

    return toSocialBudgets(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    social_budgetsId: string,
    fields: UpdateSocialBudgetsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, social_budgetsId);
    if (!existing) {
      throw socialBudgetsNotFound(social_budgetsId);
    }



    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new SocialBudgetsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, social_budgetsId, {
        season: fields.season,
        amount: fields.amount,
        currency: fields.currency,
      });
      if (!row) {
        throw socialBudgetsNotFound(social_budgetsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "social_budgets",
        social_budgetsId,
        correlationId,
      );
      const mapped = toSocialBudgets(row);



      await outbox.append(
        createSocialBudgetsEvent(
          "updated",
          { social_budgetsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toSocialBudgets(updated);
  }

}

export async function getSocialBudgetsService(): Promise<SocialBudgetsService> {
  return new SocialBudgetsService(await getDatabaseClient());
}
