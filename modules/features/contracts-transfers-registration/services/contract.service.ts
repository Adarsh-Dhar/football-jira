import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  ContractRepository,
  toContract,
} from "../repositories/contract.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  contractNotFound,
  contractInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createContractEvent } from "../events/index.ts";
import {
  assertSquadPlayerExists,
  DomainReferenceError,
} from "../../../shared/domain-references/index.ts";
import {
  CONTRACT_STATUSES,
  CONTRACT_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";
import { acquireEligibilityLocks } from "../../../shared/eligibility/matchday-eligibility.ts";
import {
  requestDomainApproval,
  resolveDomainApproval,
} from "../../../shared/operations/index.ts";

export interface ContractListQuery {
  status?: string;
  search?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateContractInput {
  title: string;
  playerId?: string;
  startsOn?: string;
  expiresOn?: string;
  documentKey?: string;
  weeklySalary?: number;
  currency?: string;
  signingBonus?: number;
  performanceBonus?: number;
  releaseClause?: string;
  agentId?: string;
}

export interface UpdateContractInput {
  title?: string;
  playerId?: string;
  startsOn?: string;
  expiresOn?: string;
  documentKey?: string;
  weeklySalary?: number;
  currency?: string;
  signingBonus?: number;
  performanceBonus?: number;
  releaseClause?: string;
  agentId?: string;
  status?: string;
}

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function actorUuid(actorId: string | undefined): string | null {
  return actorId && UUID_RE.test(actorId) ? actorId : null;
}

const EVENT_KEY_FOR: Record<
  string,
  "approved" | "activated" | "expired" | undefined
> = {
  approved: "approved",
  active: "activated",
  expired: "expired",
};

export class ContractService {
  private readonly contracts: ContractRepository;

  constructor(private readonly db: SqlClient) {
    this.contracts = new ContractRepository(db);
  }

  async list(clubId: string, query: ContractListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !CONTRACT_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown contract status: ${query.status}`);
    }

    const { rows, total } = await this.contracts.list(clubId, {
      status: query.status,
      search: query.search,
      page,
      limit,
    });

    return paginatedResult(rows.map(toContract), total, page, limit);
  }

  async get(clubId: string, contractId: string) {
    const row = await this.contracts.findById(clubId, contractId);
    if (!row) {
      throw contractNotFound(contractId);
    }
    return toContract(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateContractInput,
    correlationId?: string,
  ) {
    if (input.playerId) {
      try {
        await assertSquadPlayerExists(this.db, clubId, input.playerId);
      } catch (error) {
        if (error instanceof DomainReferenceError) {
          throw invalidInput(error.message);
        }
        throw error;
      }
    }

    const contract = await withTransaction(this.db, async (tx) => {
      const repo = new ContractRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      await acquireEligibilityLocks(tx, clubId, [input.playerId]);
      const row = await repo.create({
        clubId,
        title: input.title,
        playerId: input.playerId,
        startsOn: input.startsOn,
        expiresOn: input.expiresOn,
        documentKey: input.documentKey,
        weeklySalary: input.weeklySalary,
        currency: input.currency,
        signingBonus: input.signingBonus,
        performanceBonus: input.performanceBonus,
        releaseClause: input.releaseClause,
        agentId: input.agentId,
      });

      await outbox.append(
        createContractEvent(
          "created",
          toContract(row),
          domainEventMeta(clubId, actorId, "contract", row.id, correlationId),
        ),
      );

      // Contracts start as drafts awaiting sign-off - raise the
      // shared approval.
      await requestDomainApproval(tx, {
        clubId,
        title: `Contract: ${input.title}`,
        description: input.playerId ? `Player: ${input.playerId}` : undefined,
        payload: {
          playerId: input.playerId ?? null,
          startsOn: input.startsOn ?? null,
          expiresOn: input.expiresOn ?? null,
        },
        sourceModule: "contracts",
        sourceRef: `contract:${row.id}`,
        requestedByUserId: actorId,
      });
      return row;
    });

    return toContract(contract);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    contractId: string,
    fields: UpdateContractInput,
    correlationId?: string,
  ) {
    const existing = await this.contracts.findById(clubId, contractId);
    if (!existing) {
      throw contractNotFound(contractId);
    }

    if (fields.playerId) {
      try {
        await assertSquadPlayerExists(this.db, clubId, fields.playerId);
      } catch (error) {
        if (error instanceof DomainReferenceError) {
          throw invalidInput(error.message);
        }
        throw error;
      }
    }

    if (fields.status !== undefined) {
      if (!CONTRACT_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown contract status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          CONTRACT_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw contractInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new ContractRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      await acquireEligibilityLocks(tx, clubId, [
        existing.player_id,
        fields.playerId,
      ]);

      const row = await repo.update(clubId, contractId, {
        title: fields.title,
        playerId: fields.playerId,
        startsOn: fields.startsOn,
        expiresOn: fields.expiresOn,
        documentKey: fields.documentKey,
        weeklySalary: fields.weeklySalary,
        currency: fields.currency,
        signingBonus: fields.signingBonus,
        performanceBonus: fields.performanceBonus,
        releaseClause: fields.releaseClause,
        agentId: fields.agentId,
        status: fields.status,
      });
      if (!row) {
        throw contractNotFound(contractId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "contract",
        contractId,
        correlationId,
      );
      const mapped = toContract(row);

      if (fields.status && fields.status !== existing.status) {
        const eventKey = EVENT_KEY_FOR[fields.status];
        if (eventKey) {
          await outbox.append(
            createContractEvent(eventKey, mapped, {
              ...meta,
              causationId: meta.correlationId,
            }),
          );
          return row;
        }
      }

      await outbox.append(
        createContractEvent(
          "updated",
          { contractId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toContract(updated);
  }

  /** Approve a draft contract (draft -> approved). */
  async approve(
    clubId: string,
    actorId: string | undefined,
    contractId: string,
    correlationId?: string,
  ) {
    return this.transition(
      clubId,
      actorId,
      contractId,
      "approved",
      "approved",
      correlationId,
    );
  }

  private async transition(
    clubId: string,
    actorId: string | undefined,
    contractId: string,
    targetStatus: string,
    eventKey: "approved",
    correlationId?: string,
  ) {
    const existing = await this.contracts.findById(clubId, contractId);
    if (!existing) {
      throw contractNotFound(contractId);
    }
    if (
      !isValidTransition(
        CONTRACT_STATUS_TRANSITIONS,
        existing.status,
        targetStatus,
      )
    ) {
      throw contractInvalidTransition({
        from: existing.status,
        to: targetStatus,
      });
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new ContractRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      await acquireEligibilityLocks(tx, clubId, [existing.player_id]);

      const row = await repo.update(clubId, contractId, {
        status: targetStatus,
      });
      if (!row) {
        throw contractNotFound(contractId);
      }

      await outbox.append(
        createContractEvent(
          eventKey,
          toContract(row),
          domainEventMeta(
            clubId,
            actorId,
            "contract",
            contractId,
            correlationId,
          ),
        ),
      );

      if (targetStatus === "approved") {
        await resolveDomainApproval(tx, {
          clubId,
          sourceModule: "contracts",
          sourceRef: `contract:${contractId}`,
          decision: "approved",
          actorUserId: actorId,
        });
      }
      return row;
    });

    return toContract(updated);
  }

  /** Reject a draft contract (draft -> rejected) with a mandatory reason. */
  async reject(
    clubId: string,
    actorId: string | undefined,
    contractId: string,
    reason: string,
    correlationId?: string,
  ) {
    const trimmed = reason.trim();
    if (!trimmed) {
      throw invalidInput("A rejection reason is required");
    }

    const existing = await this.contracts.findById(clubId, contractId);
    if (!existing) {
      throw contractNotFound(contractId);
    }
    if (
      !isValidTransition(
        CONTRACT_STATUS_TRANSITIONS,
        existing.status,
        "rejected",
      )
    ) {
      throw contractInvalidTransition({
        from: existing.status,
        to: "rejected",
      });
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new ContractRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      await acquireEligibilityLocks(tx, clubId, [existing.player_id]);

      const row = await repo.update(clubId, contractId, {
        status: "rejected",
        rejectionReason: trimmed,
        rejectedByUserId: actorUuid(actorId),
        rejectedAt: new Date().toISOString(),
      });
      if (!row) {
        throw contractNotFound(contractId);
      }

      await outbox.append(
        createContractEvent(
          "rejected",
          toContract(row),
          domainEventMeta(
            clubId,
            actorId,
            "contract",
            contractId,
            correlationId,
          ),
        ),
      );

      await resolveDomainApproval(tx, {
        clubId,
        sourceModule: "contracts",
        sourceRef: `contract:${contractId}`,
        decision: "rejected",
        actorUserId: actorId,
        notes: trimmed,
      });
      return row;
    });

    return toContract(updated);
  }
}

export async function getContractService(): Promise<ContractService> {
  return new ContractService(await getDatabaseClient());
}
