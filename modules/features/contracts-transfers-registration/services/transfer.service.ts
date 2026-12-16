import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  TransferRepository,
  toTransfer,
} from "../repositories/transfer.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  transferNotFound,
  transferInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createTransferEvent } from "../events/index.ts";
import { createDomainEvent } from "../events/event.types.ts";
import { CTR_EVENT_NAMES } from "../events/event-names.ts";
import {
  TRANSFER_STATUSES,
  TRANSFER_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";
import {
  requestDomainApproval,
  resolveDomainApproval,
} from "../../../shared/operations/index.ts";

export interface TransferListQuery {
  status?: string;
  search?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateTransferInput {
  title: string;
  playerId?: string;
  otherClub?: string;
  direction?: string;
  windowId?: string;
  transferFee?: number;
  currency?: string;
  paymentTerms?: string;
  sellOnPercent?: number;
  loanFee?: number;
  wageContributionPercent?: number;
  milestones?: Record<string, unknown>[];
}

export interface UpdateTransferInput {
  title?: string;
  playerId?: string;
  otherClub?: string;
  direction?: string;
  windowId?: string;
  transferFee?: number;
  currency?: string;
  paymentTerms?: string;
  sellOnPercent?: number;
  loanFee?: number;
  wageContributionPercent?: number;
  milestones?: Record<string, unknown>[];
  status?: string;
}

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function actorUuid(actorId: string | undefined): string | null {
  return actorId && UUID_RE.test(actorId) ? actorId : null;
}

const EVENT_KEY_FOR: Record<
  string,
  "approved" | "completed" | "cancelled" | undefined
> = {
  approved: "approved",
  completed: "completed",
  cancelled: "cancelled",
};

/**
 * Squad availability contract: a completed transfer in which
 * the player leaves the club marks them unavailable to squad
 * selection. `direction` is free text; outgoing transfers are
 * recognised by out/sale/release wording.
 */
function isOutgoing(direction: string | null | undefined): boolean {
  return /out|sale|release/i.test(direction ?? "");
}

export class TransferService {
  private readonly transfers: TransferRepository;

  constructor(private readonly db: SqlClient) {
    this.transfers = new TransferRepository(db);
  }

  async list(clubId: string, query: TransferListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !TRANSFER_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown transfer status: ${query.status}`);
    }

    const { rows, total } = await this.transfers.list(clubId, {
      status: query.status,
      search: query.search,
      page,
      limit,
    });

    return paginatedResult(rows.map(toTransfer), total, page, limit);
  }

  async get(clubId: string, transferId: string) {
    const row = await this.transfers.findById(clubId, transferId);
    if (!row) {
      throw transferNotFound(transferId);
    }
    return toTransfer(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateTransferInput,
    correlationId?: string,
  ) {
    const transfer = await withTransaction(this.db, async (tx) => {
      const repo = new TransferRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        title: input.title,
        playerId: input.playerId,
        otherClub: input.otherClub,
        direction: input.direction,
        windowId: input.windowId,
        transferFee: input.transferFee,
        currency: input.currency,
        paymentTerms: input.paymentTerms,
        sellOnPercent: input.sellOnPercent,
        loanFee: input.loanFee,
        wageContributionPercent: input.wageContributionPercent,
        milestones: input.milestones,
      });

      await outbox.append(
        createTransferEvent(
          "created",
          toTransfer(row),
          domainEventMeta(clubId, actorId, "transfer", row.id, correlationId),
        ),
      );

      // Transfers start in 'negotiating' and need board sign-off -
      // raise the shared approval.
      await requestDomainApproval(tx, {
        clubId,
        title: `Transfer: ${input.title}`,
        description: [
          input.direction ? `Direction: ${input.direction}` : null,
          input.otherClub ? `Other club: ${input.otherClub}` : null,
        ].filter(Boolean).join(" · ") || undefined,
        payload: {
          playerId: input.playerId ?? null,
          direction: input.direction ?? null,
          otherClub: input.otherClub ?? null,
          windowId: input.windowId ?? null,
        },
        sourceModule: "contracts",
        sourceRef: `transfer:${row.id}`,
        requestedByUserId: actorId,
      });
      return row;
    });

    return toTransfer(transfer);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    transferId: string,
    fields: UpdateTransferInput,
    correlationId?: string,
  ) {
    const existing = await this.transfers.findById(clubId, transferId);
    if (!existing) {
      throw transferNotFound(transferId);
    }

    if (fields.status !== undefined) {
      if (!TRANSFER_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown transfer status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          TRANSFER_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw transferInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new TransferRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, transferId, {
        title: fields.title,
        playerId: fields.playerId,
        otherClub: fields.otherClub,
        direction: fields.direction,
        windowId: fields.windowId,
        transferFee: fields.transferFee,
        currency: fields.currency,
        paymentTerms: fields.paymentTerms,
        sellOnPercent: fields.sellOnPercent,
        loanFee: fields.loanFee,
        wageContributionPercent: fields.wageContributionPercent,
        milestones: fields.milestones,
        status: fields.status,
      });
      if (!row) {
        throw transferNotFound(transferId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "transfer",
        transferId,
        correlationId,
      );
      const mapped = toTransfer(row);
      const statusChanged =
        fields.status !== undefined &&
        fields.status !== existing.status;

      if (statusChanged) {
        const eventKey = EVENT_KEY_FOR[fields.status!];
        if (eventKey) {
          await outbox.append(
            createTransferEvent(eventKey, mapped, {
              ...meta,
              causationId: meta.correlationId,
            }),
          );
        }

        // Squad availability contract: an outgoing completed
        // transfer releases the player from the squad.
        const direction = fields.direction ?? existing.direction;
        const playerId = mapped.playerId ?? row.player_id ?? undefined;
        if (
          fields.status === "completed" &&
          isOutgoing(direction) &&
          playerId
        ) {
          await outbox.append(
            createDomainEvent(
              CTR_EVENT_NAMES.squadSignals.playerReleased,
              {
                transferId: row.id,
                playerId,
                direction: direction ?? null,
                otherClub: mapped.otherClub,
              },
              {
                ...meta,
                aggregateType: "player",
                aggregateId: playerId,
                causationId: meta.correlationId,
              },
            ),
          );
        }

        if (eventKey) {
          return row;
        }
      }

      await outbox.append(
        createTransferEvent(
          "updated",
          { transferId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toTransfer(updated);
  }

  /** Approve a negotiating transfer (negotiating -> approved). */
  async approve(
    clubId: string,
    actorId: string | undefined,
    transferId: string,
    correlationId?: string,
  ) {
    const existing = await this.transfers.findById(clubId, transferId);
    if (!existing) {
      throw transferNotFound(transferId);
    }
    if (
      !isValidTransition(
        TRANSFER_STATUS_TRANSITIONS,
        existing.status,
        "approved",
      )
    ) {
      throw transferInvalidTransition({
        from: existing.status,
        to: "approved",
      });
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new TransferRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, transferId, {
        status: "approved",
      });
      if (!row) {
        throw transferNotFound(transferId);
      }

      await outbox.append(
        createTransferEvent(
          "approved",
          toTransfer(row),
          domainEventMeta(
            clubId,
            actorId,
            "transfer",
            transferId,
            correlationId,
          ),
        ),
      );

      await resolveDomainApproval(tx, {
        clubId,
        sourceModule: "contracts",
        sourceRef: `transfer:${transferId}`,
        decision: "approved",
        actorUserId: actorId,
      });
      return row;
    });

    return toTransfer(updated);
  }

  /** Reject a negotiating transfer (negotiating -> rejected) with a mandatory reason. */
  async reject(
    clubId: string,
    actorId: string | undefined,
    transferId: string,
    reason: string,
    correlationId?: string,
  ) {
    const trimmed = reason.trim();
    if (!trimmed) {
      throw invalidInput("A rejection reason is required");
    }

    const existing = await this.transfers.findById(clubId, transferId);
    if (!existing) {
      throw transferNotFound(transferId);
    }
    if (
      !isValidTransition(
        TRANSFER_STATUS_TRANSITIONS,
        existing.status,
        "rejected",
      )
    ) {
      throw transferInvalidTransition({
        from: existing.status,
        to: "rejected",
      });
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new TransferRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, transferId, {
        status: "rejected",
        rejectionReason: trimmed,
        rejectedByUserId: actorUuid(actorId),
        rejectedAt: new Date().toISOString(),
      });
      if (!row) {
        throw transferNotFound(transferId);
      }

      await outbox.append(
        createTransferEvent(
          "rejected",
          toTransfer(row),
          domainEventMeta(
            clubId,
            actorId,
            "transfer",
            transferId,
            correlationId,
          ),
        ),
      );

      await resolveDomainApproval(tx, {
        clubId,
        sourceModule: "contracts",
        sourceRef: `transfer:${transferId}`,
        decision: "rejected",
        actorUserId: actorId,
        notes: trimmed,
      });
      return row;
    });

    return toTransfer(updated);
  }
}

export async function getTransferService(): Promise<TransferService> {
  return new TransferService(await getDatabaseClient());
}
