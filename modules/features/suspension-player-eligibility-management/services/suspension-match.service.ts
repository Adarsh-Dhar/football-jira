import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  SuspensionMatchRepository,
  toSuspensionMatch,
} from "../repositories/suspension-match.repository.ts";
import {
  SuspensionRepository,
  toSuspension,
} from "../repositories/suspension.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  suspensionMatchNotFound,
  suspensionMatchAlreadyServed,
  suspensionNotFound,
  suspensionInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import {
  createSuspensionEvent,
  createSuspensionMatchEvent,
} from "../events/index.ts";
import {
  domainEventMeta,
  paginatedResult,
} from "../utils/index.ts";
import { acquireEligibilityLocks } from "../../../shared/eligibility/matchday-eligibility.ts";

export interface SuspensionMatchListQuery {
  suspensionId?: string;
  fixtureId?: string;
  served?: boolean;
  page?: number;
  pageSize?: number;
}

export interface CreateSuspensionMatchInput {
  suspensionId: string;
  fixtureId: string;
  served?: boolean;
}

export interface UpdateSuspensionMatchInput {
  suspensionId?: string;
  fixtureId?: string;
  served?: boolean;
}

/**
 * Suspension calendar entries. Marking enough matches as
 * served completes the suspension: the parent suspension
 * transitions to 'served' inside the same transaction.
 */
export class SuspensionMatchService {
  private readonly matches: SuspensionMatchRepository;
  private readonly suspensions: SuspensionRepository;

  constructor(private readonly db: SqlClient) {
    this.matches = new SuspensionMatchRepository(db);
    this.suspensions = new SuspensionRepository(db);
  }

  async list(clubId: string, query: SuspensionMatchListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    const { rows, total } = await this.matches.list(clubId, {
      suspensionId: query.suspensionId,
      fixtureId: query.fixtureId,
      served: query.served,
      page,
      limit,
    });

    return paginatedResult(rows.map(toSuspensionMatch), total, page, limit);
  }

  async get(clubId: string, matchId: string) {
    const row = await this.matches.findById(clubId, matchId);
    if (!row) {
      throw suspensionMatchNotFound(matchId);
    }
    return toSuspensionMatch(row);
  }

  private async assertSuspensionServable(
    clubId: string,
    suspensionId: string,
  ) {
    const suspension = await this.suspensions.findById(
      clubId,
      suspensionId,
    );
    if (!suspension) {
      throw suspensionNotFound(suspensionId);
    }
    if (
      suspension.status === "served" ||
      suspension.status === "overturned"
    ) {
      throw suspensionInvalidTransition({
        reason: `Suspension is ${suspension.status}`,
      });
    }
    return suspension;
  }

  /**
   * After a match record changes, complete the parent
   * suspension once enough fixtures have been served. Runs
   * inside the caller's transaction.
   */
  private async maybeCompleteSuspension(
    tx: SqlClient,
    clubId: string,
    suspensionId: string,
    actorId: string | undefined,
    correlationId?: string,
  ) {
    const suspensions = new SuspensionRepository(tx);
    const matches = new SuspensionMatchRepository(tx);
    const outbox = new EventOutboxWriter(tx);

    const suspension = await suspensions.findById(
      clubId,
      suspensionId,
    );
    if (!suspension) {
      return;
    }
    if (
      suspension.status !== "pending" &&
      suspension.status !== "active"
    ) {
      return;
    }

    const servedCount = await matches.countServedForSuspension(
      clubId,
      suspensionId,
    );
    if (servedCount < suspension.matches_banned) {
      return;
    }

    const row = await suspensions.update(clubId, suspensionId, {
      status: "served",
    });
    if (row) {
      await outbox.append(
        createSuspensionEvent(
          "served",
          toSuspension(row),
          {
            ...domainEventMeta(
              clubId,
              actorId,
              "suspension",
              suspensionId,
              correlationId,
            ),
            causationId: correlationId,
          },
        ),
      );
    }
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateSuspensionMatchInput,
    correlationId?: string,
  ) {
    const suspension = await this.assertSuspensionServable(
      clubId,
      input.suspensionId,
    );

    const duplicate = await this.matches.findBySuspensionAndFixture(
      clubId,
      input.suspensionId,
      input.fixtureId,
    );
    if (duplicate) {
      throw invalidInput(
        "This fixture is already recorded against the suspension",
        {
          suspensionId: input.suspensionId,
          fixtureId: input.fixtureId,
        },
      );
    }

    const match = await withTransaction(this.db, async (tx) => {
      const repo = new SuspensionMatchRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      // Serving matches can complete the suspension, which changes
      // the player's eligibility - take the same lock selection
      // writers use.
      await acquireEligibilityLocks(tx, clubId, [suspension.player_id]);
      const row = await repo.create({
        clubId,
        suspensionId: input.suspensionId,
        fixtureId: input.fixtureId,
        served: input.served,
      });

      const meta = domainEventMeta(
        clubId,
        actorId,
        "suspension_match",
        row.id,
        correlationId,
      );
      await outbox.append(
        createSuspensionMatchEvent("created", toSuspensionMatch(row), meta),
      );
      if (row.served === true) {
        await outbox.append(
          createSuspensionMatchEvent("served", toSuspensionMatch(row), {
            ...meta,
            causationId: meta.correlationId,
          }),
        );
      }

      await this.maybeCompleteSuspension(
        tx,
        clubId,
        input.suspensionId,
        actorId,
        correlationId,
      );
      return row;
    });

    return toSuspensionMatch(match);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    matchId: string,
    fields: UpdateSuspensionMatchInput,
    correlationId?: string,
  ) {
    const existing = await this.matches.findById(clubId, matchId);
    if (!existing) {
      throw suspensionMatchNotFound(matchId);
    }

    const targetSuspensionId =
      fields.suspensionId ?? existing.suspension_id;
    const targetSuspension = await this.assertSuspensionServable(
      clubId,
      targetSuspensionId,
    );

    if (existing.served === true && fields.served === false) {
      // Un-serving is allowed while the suspension is still open;
      // the completion check below simply stops short.
    } else if (existing.served === true && fields.served === true) {
      throw suspensionMatchAlreadyServed({ matchId });
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new SuspensionMatchRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      // Lock the players of BOTH suspensions when a match moves
      // between them, so neither player's eligibility can change
      // concurrently with a selection write.
      const lockPlayerIds = [targetSuspension.player_id];
      if (
        fields.suspensionId &&
        fields.suspensionId !== existing.suspension_id
      ) {
        const prior = await this.suspensions.findById(
          clubId,
          existing.suspension_id,
        );
        if (prior) lockPlayerIds.push(prior.player_id);
      }
      await acquireEligibilityLocks(tx, clubId, lockPlayerIds);
      const row = await repo.update(clubId, matchId, {
        suspensionId: fields.suspensionId,
        fixtureId: fields.fixtureId,
        served: fields.served,
      });
      if (!row) {
        throw suspensionMatchNotFound(matchId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "suspension_match",
        matchId,
        correlationId,
      );
      const mapped = toSuspensionMatch(row);

      if (fields.served === true && existing.served !== true) {
        await outbox.append(
          createSuspensionMatchEvent("served", mapped, {
            ...meta,
            causationId: meta.correlationId,
          }),
        );
      } else {
        await outbox.append(
          createSuspensionMatchEvent(
            "updated",
            { matchId, changes: Object.keys(fields) },
            meta,
          ),
        );
      }

      await this.maybeCompleteSuspension(
        tx,
        clubId,
        targetSuspensionId,
        actorId,
        correlationId,
      );
      return row;
    });

    return toSuspensionMatch(updated);
  }
}

export async function getSuspensionMatchService(): Promise<SuspensionMatchService> {
  return new SuspensionMatchService(await getDatabaseClient());
}
