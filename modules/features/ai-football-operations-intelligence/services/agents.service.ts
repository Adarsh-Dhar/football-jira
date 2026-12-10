import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  AgentsRepository,
  toAgents,
} from "../repositories/agents.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  agentsNotFound,
  agentsInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createAgentsEvent, agentsEventNames } from "../events/index.ts";
import {
  AGENTS_STATUSES,
  AGENTS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface AgentsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateAgentsInput {
  title: string;
  agentType?: string;
  purpose?: string;
}

export interface UpdateAgentsInput {
  title?: string;
  agentType?: string;
  purpose?: string;
  status?: string;
}


export class AgentsService {
  private readonly repo: AgentsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new AgentsRepository(db);
  }

  async list(clubId: string, query: AgentsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !AGENTS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown agents status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toAgents), total, page, limit);
  }

  async get(clubId: string, agentsId: string) {
    const row = await this.repo.findById(clubId, agentsId);
    if (!row) {
      throw agentsNotFound(agentsId);
    }
    return toAgents(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateAgentsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new AgentsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        title: input.title,
        agentType: input.agentType,
        purpose: input.purpose,
      });

      await outbox.append(
        createAgentsEvent(
          "created",
          toAgents(row),
          domainEventMeta(clubId, actorId, "agents", row.id, correlationId),
        ),
      );
      return row;
    });

    return toAgents(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    agentsId: string,
    fields: UpdateAgentsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, agentsId);
    if (!existing) {
      throw agentsNotFound(agentsId);
    }

    if (fields.status !== undefined) {
      if (!AGENTS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown agents status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          AGENTS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw agentsInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new AgentsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, agentsId, {
        title: fields.title,
        agentType: fields.agentType,
        purpose: fields.purpose,
        status: fields.status,
      });
      if (!row) {
        throw agentsNotFound(agentsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "agents",
        agentsId,
        correlationId,
      );
      const mapped = toAgents(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createAgentsEvent(
            fields.status as keyof typeof agentsEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createAgentsEvent(
          "updated",
          { agentsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toAgents(updated);
  }

}

export async function getAgentsService(): Promise<AgentsService> {
  return new AgentsService(await getDatabaseClient());
}
