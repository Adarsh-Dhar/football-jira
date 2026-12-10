import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  AgentCommunicationsRepository,
  toAgentCommunications,
} from "../repositories/agent-communications.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  agentCommunicationsNotFound,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createAgentCommunicationsEvent, agentCommunicationsEventNames } from "../events/index.ts";
import {
  domainEventMeta,
  paginatedResult,
} from "../utils/index.ts";

export interface AgentCommunicationsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateAgentCommunicationsInput {
  playerId: string;
  agentRef?: string;
  summary?: string;
  occurredOn?: string;
}

export interface UpdateAgentCommunicationsInput {
  playerId?: string;
  agentRef?: string;
  summary?: string;
  occurredOn?: string;
}


export class AgentCommunicationsService {
  private readonly repo: AgentCommunicationsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new AgentCommunicationsRepository(db);
  }

  async list(clubId: string, query: AgentCommunicationsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;


    const { rows, total } = await this.repo.list(clubId, {
      page,
      limit,
    });

    return paginatedResult(rows.map(toAgentCommunications), total, page, limit);
  }

  async get(clubId: string, agent_communicationsId: string) {
    const row = await this.repo.findById(clubId, agent_communicationsId);
    if (!row) {
      throw agentCommunicationsNotFound(agent_communicationsId);
    }
    return toAgentCommunications(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateAgentCommunicationsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new AgentCommunicationsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        playerId: input.playerId,
        agentRef: input.agentRef,
        summary: input.summary,
        occurredOn: input.occurredOn,
      });

      await outbox.append(
        createAgentCommunicationsEvent(
          "created",
          toAgentCommunications(row),
          domainEventMeta(clubId, actorId, "agent_communications", row.id, correlationId),
        ),
      );
      return row;
    });

    return toAgentCommunications(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    agent_communicationsId: string,
    fields: UpdateAgentCommunicationsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, agent_communicationsId);
    if (!existing) {
      throw agentCommunicationsNotFound(agent_communicationsId);
    }



    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new AgentCommunicationsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, agent_communicationsId, {
        playerId: fields.playerId,
        agentRef: fields.agentRef,
        summary: fields.summary,
        occurredOn: fields.occurredOn,
      });
      if (!row) {
        throw agentCommunicationsNotFound(agent_communicationsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "agent_communications",
        agent_communicationsId,
        correlationId,
      );
      const mapped = toAgentCommunications(row);



      await outbox.append(
        createAgentCommunicationsEvent(
          "updated",
          { agent_communicationsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toAgentCommunications(updated);
  }

}

export async function getAgentCommunicationsService(): Promise<AgentCommunicationsService> {
  return new AgentCommunicationsService(await getDatabaseClient());
}
