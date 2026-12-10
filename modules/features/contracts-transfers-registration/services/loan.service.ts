import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  LoanRepository,
  toLoan,
} from "../repositories/loan.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  loanNotFound,
  loanInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createLoanEvent } from "../events/index.ts";
import { createDomainEvent } from "../events/event.types.ts";
import { CTR_EVENT_NAMES } from "../events/event-names.ts";
import {
  LOAN_STATUSES,
  LOAN_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface LoanListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateLoanInput {
  title: string;
  playerId?: string;
  otherClub?: string;
  startsOn?: string;
  endsOn?: string;
}

export interface UpdateLoanInput {
  title?: string;
  playerId?: string;
  otherClub?: string;
  startsOn?: string;
  endsOn?: string;
  status?: string;
}

const EVENT_KEY_FOR: Record<
  string,
  "activated" | "ended" | undefined
> = {
  active: "activated",
  ended: "ended",
};

export class LoanService {
  private readonly loans: LoanRepository;

  constructor(private readonly db: SqlClient) {
    this.loans = new LoanRepository(db);
  }

  async list(clubId: string, query: LoanListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !LOAN_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown loan status: ${query.status}`);
    }

    const { rows, total } = await this.loans.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toLoan), total, page, limit);
  }

  async get(clubId: string, loanId: string) {
    const row = await this.loans.findById(clubId, loanId);
    if (!row) {
      throw loanNotFound(loanId);
    }
    return toLoan(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateLoanInput,
    correlationId?: string,
  ) {
    const loan = await withTransaction(this.db, async (tx) => {
      const repo = new LoanRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        title: input.title,
        playerId: input.playerId,
        otherClub: input.otherClub,
        startsOn: input.startsOn,
        endsOn: input.endsOn,
      });

      await outbox.append(
        createLoanEvent(
          "created",
          toLoan(row),
          domainEventMeta(clubId, actorId, "loan", row.id, correlationId),
        ),
      );
      return row;
    });

    return toLoan(loan);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    loanId: string,
    fields: UpdateLoanInput,
    correlationId?: string,
  ) {
    const existing = await this.loans.findById(clubId, loanId);
    if (!existing) {
      throw loanNotFound(loanId);
    }

    if (fields.status !== undefined) {
      if (!LOAN_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown loan status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          LOAN_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw loanInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new LoanRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, loanId, {
        title: fields.title,
        playerId: fields.playerId,
        otherClub: fields.otherClub,
        startsOn: fields.startsOn,
        endsOn: fields.endsOn,
        status: fields.status,
      });
      if (!row) {
        throw loanNotFound(loanId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "loan",
        loanId,
        correlationId,
      );
      const mapped = toLoan(row);
      const statusChanged =
        fields.status !== undefined &&
        fields.status !== existing.status;

      if (statusChanged) {
        const eventKey = EVENT_KEY_FOR[fields.status!];
        if (eventKey) {
          await outbox.append(
            createLoanEvent(eventKey, mapped, {
              ...meta,
              causationId: meta.correlationId,
            }),
          );
        }

        // Squad availability contract: squad-player-coordination
        // consumes ctr.loan.started / ctr.loan.completed from
        // ctr_event_outbox to flag the player unavailable /
        // available again.
        const signalName =
          fields.status === "active"
            ? CTR_EVENT_NAMES.squadSignals.loanStarted
            : fields.status === "ended"
              ? CTR_EVENT_NAMES.squadSignals.loanCompleted
              : null;
        const playerId = mapped.playerId ?? row.player_id ?? undefined;
        if (signalName && playerId) {
          await outbox.append(
            createDomainEvent(
              signalName,
              {
                loanId: row.id,
                playerId,
                status: fields.status,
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
        createLoanEvent(
          "updated",
          { loanId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toLoan(updated);
  }
}

export async function getLoanService(): Promise<LoanService> {
  return new LoanService(await getDatabaseClient());
}
