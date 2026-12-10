import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  CampaignsRepository,
  toCampaigns,
} from "../repositories/campaigns.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  campaignsNotFound,
  campaignsInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createCampaignsEvent, campaignsEventNames } from "../events/index.ts";
import {
  CAMPAIGNS_STATUSES,
  CAMPAIGNS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface CampaignsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateCampaignsInput {
  title: string;
  sponsorId?: string;
  startsOn?: string;
  endsOn?: string;
}

export interface UpdateCampaignsInput {
  title?: string;
  sponsorId?: string;
  startsOn?: string;
  endsOn?: string;
  status?: string;
}


export class CampaignsService {
  private readonly repo: CampaignsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new CampaignsRepository(db);
  }

  async list(clubId: string, query: CampaignsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !CAMPAIGNS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown campaigns status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toCampaigns), total, page, limit);
  }

  async get(clubId: string, campaignsId: string) {
    const row = await this.repo.findById(clubId, campaignsId);
    if (!row) {
      throw campaignsNotFound(campaignsId);
    }
    return toCampaigns(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateCampaignsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new CampaignsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        title: input.title,
        sponsorId: input.sponsorId,
        startsOn: input.startsOn,
        endsOn: input.endsOn,
      });

      await outbox.append(
        createCampaignsEvent(
          "created",
          toCampaigns(row),
          domainEventMeta(clubId, actorId, "campaigns", row.id, correlationId),
        ),
      );
      return row;
    });

    return toCampaigns(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    campaignsId: string,
    fields: UpdateCampaignsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, campaignsId);
    if (!existing) {
      throw campaignsNotFound(campaignsId);
    }

    if (fields.status !== undefined) {
      if (!CAMPAIGNS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown campaigns status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          CAMPAIGNS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw campaignsInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new CampaignsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, campaignsId, {
        title: fields.title,
        sponsorId: fields.sponsorId,
        startsOn: fields.startsOn,
        endsOn: fields.endsOn,
        status: fields.status,
      });
      if (!row) {
        throw campaignsNotFound(campaignsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "campaigns",
        campaignsId,
        correlationId,
      );
      const mapped = toCampaigns(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createCampaignsEvent(
            fields.status as keyof typeof campaignsEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createCampaignsEvent(
          "updated",
          { campaignsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toCampaigns(updated);
  }
  /** approve -> approved */
  async approve(
    clubId: string,
    actorId: string | undefined,
    campaignsId: string,
    correlationId?: string,
  ) {
    return this.transitionTo(
      clubId,
      actorId,
      campaignsId,
      "approved",
      correlationId,
    );
  }
  private async transitionTo(
    clubId: string,
    actorId: string | undefined,
    campaignsId: string,
    targetStatus: string,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, campaignsId);
    if (!existing) {
      throw campaignsNotFound(campaignsId);
    }
    if (
      !isValidTransition(
        CAMPAIGNS_STATUS_TRANSITIONS,
        existing.status,
        targetStatus,
      )
    ) {
      throw campaignsInvalidTransition({
        from: existing.status,
        to: targetStatus,
      });
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new CampaignsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, campaignsId, {
        status: targetStatus,
      });
      if (!row) {
        throw campaignsNotFound(campaignsId);
      }

      await outbox.append(
        createCampaignsEvent(
          targetStatus as keyof typeof campaignsEventNames,
          toCampaigns(row),
          domainEventMeta(
            clubId,
            actorId,
            "campaigns",
            campaignsId,
            correlationId,
          ),
        ),
      );
      return row;
    });

    return toCampaigns(updated);
  }

}

export async function getCampaignsService(): Promise<CampaignsService> {
  return new CampaignsService(await getDatabaseClient());
}
