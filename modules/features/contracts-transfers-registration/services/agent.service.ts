import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  AgentRepository,
  toAgent,
} from "../repositories/agent.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import { agentNotFound } from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createAgentEvent } from "../events/index.ts";
import {
  AGENT_STATUSES,
  AGENT_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface AgentListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateAgentInput {
  title: string;
  agency?: string;
  contact?: string;
}

export interface UpdateAgentInput {
  title?: string;
  agency?: string;
  contact?: string;
  status?: string;
}

const EVENT_KEY_FOR: Record<
  string,
  "activated" | "deactivated" | undefined
> = {
  active: "activated",
  inactive: "deactivated",
};

export class AgentService {
  private readonly agents: AgentRepository;

  constructor(private readonly db: SqlClient) {
    this.agents = new AgentRepository(db);
  }

  async list(clubId: string, query: AgentListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !AGENT_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown agent status: ${query.status}`);
    }

    const { rows, total } = await this.agents.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toAgent), total, page, limit);
  }

  async get(clubId: string, agentId: string) {
    const row = await this.agents.findById(clubId, agentId);
    if (!row) {
      throw agentNotFound(agentId);
    }
    return toAgent(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateAgentInput,
    correlationId?: string,
  ) {
    const agent = await withTransaction(this.db, async (tx) => {
      const repo = new AgentRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        title: input.title,
        agency: input.agency,
        contact: input.contact,
      });

      await outbox.append(
        createAgentEvent(
          "created",
          toAgent(row),
          domainEventMeta(clubId, actorId, "agent", row.id, correlationId),
        ),
      );
      return row;
    });

    return toAgent(agent);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    agentId: string,
    fields: UpdateAgentInput,
    correlationId?: string,
  ) {
    const existing = await this.agents.findById(clubId, agentId);
    if (!existing) {
      throw agentNotFound(agentId);
    }

    if (fields.status !== undefined) {
      if (!AGENT_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown agent status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          AGENT_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw invalidInput(
          `Invalid agent status transition: ${existing.status} -> ${fields.status}`,
        );
      }
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new AgentRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, agentId, {
        title: fields.title,
        agency: fields.agency,
        contact: fields.contact,
        status: fields.status,
      });
      if (!row) {
        throw agentNotFound(agentId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "agent",
        agentId,
        correlationId,
      );
      const mapped = toAgent(row);

      if (fields.status && fields.status !== existing.status) {
        const eventKey = EVENT_KEY_FOR[fields.status];
        if (eventKey) {
          await outbox.append(
            createAgentEvent(eventKey, mapped, {
              ...meta,
              causationId: meta.correlationId,
            }),
          );
          return row;
        }
      }

      await outbox.append(
        createAgentEvent(
          "updated",
          { agentId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toAgent(updated);
  }
}

export async function getAgentService(): Promise<AgentService> {
  return new AgentService(await getDatabaseClient());
}
