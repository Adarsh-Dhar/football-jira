import { randomUUID } from "node:crypto";

import {
  getDatabaseClient,
  withTransaction,
} from "../database/index.ts";
import type { SqlClient } from "../database/index.ts";
import {
  briefingNotFound,
  invalidBriefingTransition,
} from "../errors/index.ts";
import { createBriefingEvent } from "../events/index.ts";
import {
  BriefingRepository,
  toBriefing,
} from "../repositories/briefings.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import type { PageQuery, PageResult } from "../types/index.ts";
import { pageMeta } from "../types/index.ts";

export const BRIEFING_STATUSES = [
  "draft",
  "published",
  "archived",
] as const;

export type BriefingStatus = (typeof BRIEFING_STATUSES)[number];

/** Allowed status transitions. */
const TRANSITIONS: Record<BriefingStatus, BriefingStatus[]> = {
  draft: ["published", "archived"],
  published: ["archived"],
  archived: [],
};

function domainEventMeta(
  clubId: string,
  actorId: string | undefined,
  briefingId: string,
  correlationId?: string,
) {
  return {
    clubId,
    aggregateType: "briefing",
    aggregateId: briefingId,
    correlationId: correlationId ?? randomUUID(),
    actorId,
  };
}

export interface BriefingListQuery extends PageQuery {
  status?: string;
}

export interface CreateBriefingInput {
  title: string;
  briefingDate: string;
  summary?: string;
  audienceRole?: string;
}

export interface UpdateBriefingInput
  extends Partial<CreateBriefingInput> {
  status?: string;
}

export class BriefingService {
  private readonly briefings: BriefingRepository;

  constructor(private readonly db: SqlClient) {
    this.briefings = new BriefingRepository(db);
  }

  private assertStatus(status: string) {
    if (
      !BRIEFING_STATUSES.includes(status as BriefingStatus)
    ) {
      throw invalidBriefingTransition("unknown", status);
    }
  }

  async list(
    clubId: string,
    query: BriefingListQuery,
  ): Promise<PageResult<ReturnType<typeof toBriefing>>> {
    if (query.status) {
      this.assertStatus(query.status);
    }
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 25;
    const { rows, total } = await this.briefings.list(clubId, {
      status: query.status,
      page,
      pageSize,
    });

    return {
      data: rows.map(toBriefing),
      meta: pageMeta(total, page, pageSize),
    };
  }

  async get(clubId: string, briefingId: string) {
    const row = await this.briefings.findById(clubId, briefingId);
    if (!row) {
      throw briefingNotFound(briefingId);
    }
    return toBriefing(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateBriefingInput,
    correlationId?: string,
  ) {
    const briefing = await withTransaction(this.db, async (tx) => {
      const repo = new BriefingRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        title: input.title,
        briefingDate: input.briefingDate,
        summary: input.summary,
        audienceRole: input.audienceRole,
      });

      await outbox.append(
        createBriefingEvent(
          "created",
          toBriefing(row),
          domainEventMeta(clubId, actorId, row.id, correlationId),
        ),
      );
      return row;
    });

    return toBriefing(briefing);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    briefingId: string,
    input: UpdateBriefingInput,
    correlationId?: string,
  ) {
    const existing = await this.briefings.findById(
      clubId,
      briefingId,
    );
    if (!existing) {
      throw briefingNotFound(briefingId);
    }

    const from = existing.status as BriefingStatus;
    let eventKey: "updated" | "published" | "archived" = "updated";

    if (input.status !== undefined) {
      this.assertStatus(input.status);
      const to = input.status as BriefingStatus;
      if (to !== from) {
        if (!TRANSITIONS[from].includes(to)) {
          throw invalidBriefingTransition(from, to);
        }
        eventKey =
          to === "published"
            ? "published"
            : to === "archived"
              ? "archived"
              : "updated";
      }
    } else if (from === "archived") {
      throw invalidBriefingTransition(from);
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new BriefingRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.update(clubId, briefingId, {
        title: input.title,
        briefingDate: input.briefingDate,
        summary: input.summary,
        audienceRole: input.audienceRole,
        status: input.status,
      });
      if (!row) {
        throw briefingNotFound(briefingId);
      }

      await outbox.append(
        createBriefingEvent(
          eventKey,
          {
            ...toBriefing(row),
            previousStatus: from,
          },
          domainEventMeta(clubId, actorId, briefingId, correlationId),
        ),
      );
      return row;
    });

    return toBriefing(updated);
  }
}

export async function getBriefingService(): Promise<BriefingService> {
  return new BriefingService(await getDatabaseClient());
}
