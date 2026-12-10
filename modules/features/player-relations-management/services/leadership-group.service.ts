import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  LeadershipGroupRepository,
  toLeadershipGroup,
} from "../repositories/leadership-group.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  leadershipGroupNotFound,
  leadershipGroupInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createLeadershipGroupEvent, leadershipGroupEventNames } from "../events/index.ts";
import {
  LEADERSHIP_GROUP_STATUSES,
  LEADERSHIP_GROUP_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface LeadershipGroupListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateLeadershipGroupInput {
  playerId: string;
  leadershipRole: string;
  fromOn?: string;
}

export interface UpdateLeadershipGroupInput {
  playerId?: string;
  leadershipRole?: string;
  fromOn?: string;
  status?: string;
}


export class LeadershipGroupService {
  private readonly repo: LeadershipGroupRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new LeadershipGroupRepository(db);
  }

  async list(clubId: string, query: LeadershipGroupListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !LEADERSHIP_GROUP_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown leadership-group status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toLeadershipGroup), total, page, limit);
  }

  async get(clubId: string, leadership_groupId: string) {
    const row = await this.repo.findById(clubId, leadership_groupId);
    if (!row) {
      throw leadershipGroupNotFound(leadership_groupId);
    }
    return toLeadershipGroup(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateLeadershipGroupInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new LeadershipGroupRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        playerId: input.playerId,
        leadershipRole: input.leadershipRole,
        fromOn: input.fromOn,
      });

      await outbox.append(
        createLeadershipGroupEvent(
          "created",
          toLeadershipGroup(row),
          domainEventMeta(clubId, actorId, "leadership_group", row.id, correlationId),
        ),
      );
      return row;
    });

    return toLeadershipGroup(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    leadership_groupId: string,
    fields: UpdateLeadershipGroupInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, leadership_groupId);
    if (!existing) {
      throw leadershipGroupNotFound(leadership_groupId);
    }

    if (fields.status !== undefined) {
      if (!LEADERSHIP_GROUP_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown leadership-group status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          LEADERSHIP_GROUP_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw leadershipGroupInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new LeadershipGroupRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, leadership_groupId, {
        playerId: fields.playerId,
        leadershipRole: fields.leadershipRole,
        fromOn: fields.fromOn,
        status: fields.status,
      });
      if (!row) {
        throw leadershipGroupNotFound(leadership_groupId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "leadership_group",
        leadership_groupId,
        correlationId,
      );
      const mapped = toLeadershipGroup(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createLeadershipGroupEvent(
            fields.status as keyof typeof leadershipGroupEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createLeadershipGroupEvent(
          "updated",
          { leadership_groupId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toLeadershipGroup(updated);
  }

}

export async function getLeadershipGroupService(): Promise<LeadershipGroupService> {
  return new LeadershipGroupService(await getDatabaseClient());
}
