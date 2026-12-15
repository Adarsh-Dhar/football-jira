import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  SquadPlayerRepository,
  toSquadPlayer,
} from "../repositories/player.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  playerNotFound,
  playerInvalidStatus,
  playerSquadNumberConflict,
  invalidInput,
} from "../errors/index.ts";
import { createPlayerEvent } from "../events/index.ts";
import {
  PLAYER_STATUSES,
  PLAYER_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";
import { acquireEligibilityLocks } from "../../../shared/eligibility/matchday-eligibility.ts";

export interface SquadPlayerListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateSquadPlayerInput {
  fullName: string;
  squadNumber?: number;
  position?: string;
  dateOfBirth?: string;
  nationality?: string;
}

export interface UpdateSquadPlayerInput {
  fullName?: string;
  squadNumber?: number;
  position?: string;
  dateOfBirth?: string;
  nationality?: string;
  status?: string;
}

export class SquadPlayerService {
  private readonly players: SquadPlayerRepository;

  constructor(private readonly db: SqlClient) {
    this.players = new SquadPlayerRepository(db);
  }

  async list(clubId: string, query: SquadPlayerListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (
      query.status &&
      !PLAYER_STATUSES.includes(query.status as never)
    ) {
      throw invalidInput(`Unknown player status: ${query.status}`);
    }

    const { rows, total } = await this.players.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toSquadPlayer), total, page, limit);
  }

  async get(clubId: string, playerId: string) {
    const row = await this.players.findById(clubId, playerId);
    if (!row) {
      throw playerNotFound(playerId);
    }
    return toSquadPlayer(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateSquadPlayerInput,
    correlationId?: string,
  ) {
    if (
      input.squadNumber !== undefined &&
      (await this.players.findBySquadNumber(clubId, input.squadNumber))
    ) {
      throw playerSquadNumberConflict(input.squadNumber);
    }

    const player = await this.players.create({
      clubId,
      fullName: input.fullName,
      squadNumber: input.squadNumber,
      position: input.position,
      dateOfBirth: input.dateOfBirth,
      nationality: input.nationality,
    });

    await new EventOutboxWriter(this.db).append(
      createPlayerEvent(
        "created",
        toSquadPlayer(player),
        domainEventMeta(
          clubId,
          actorId,
          "player",
          player.id,
          correlationId,
        ),
      ),
    );

    return toSquadPlayer(player);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    playerId: string,
    fields: UpdateSquadPlayerInput,
    correlationId?: string,
  ) {
    const existing = await this.players.findById(clubId, playerId);
    if (!existing) {
      throw playerNotFound(playerId);
    }

    if (existing.status === "departed") {
      throw playerInvalidStatus({
        reason: "Departed players cannot be modified",
      });
    }

    if (fields.status !== undefined) {
      if (
        !PLAYER_STATUSES.includes(fields.status as never)
      ) {
        throw invalidInput(`Unknown player status: ${fields.status}`);
      }
      if (
        fields.status !== existing.status &&
        !isValidTransition(
          PLAYER_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw playerInvalidStatus({
          from: existing.status,
          to: fields.status,
        });
      }
    }

    if (fields.squadNumber !== undefined) {
      const conflict = await this.players.findBySquadNumber(
        clubId,
        fields.squadNumber,
      );
      if (conflict && conflict.id !== playerId) {
        throw playerSquadNumberConflict(fields.squadNumber);
      }
    }

    // Squad status feeds matchday eligibility, so the update and
    // its events run under the per-player eligibility lock.
    return withTransaction(this.db, async (tx) => {
      const players = new SquadPlayerRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      await acquireEligibilityLocks(tx, clubId, [playerId]);

      const updated = await players.update(clubId, playerId, {
        fullName: fields.fullName,
        squadNumber: fields.squadNumber,
        position: fields.position,
        dateOfBirth: fields.dateOfBirth,
        nationality: fields.nationality,
        status: fields.status,
      });
      if (!updated) {
        throw playerNotFound(playerId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "player",
        playerId,
        correlationId,
      );

    if (fields.status && fields.status !== existing.status) {
      await outbox.append(
        createPlayerEvent(
          "statusChanged",
          {
            playerId,
            from: existing.status,
            to: fields.status,
          },
          meta,
        ),
      );
      // Lifecycle events other modules (academy, contracts)
      // consume to mirror squad status.
      if (existing.status === "active" && fields.status === "on_loan") {
        await outbox.append(
          createPlayerEvent(
            "loanStarted",
            { playerId, from: existing.status, to: fields.status },
            meta,
          ),
        );
      }
      if (existing.status === "on_loan" && fields.status === "active") {
        await outbox.append(
          createPlayerEvent(
            "returned",
            { playerId, from: existing.status, to: fields.status },
            meta,
          ),
        );
      }
      } else {
        await outbox.append(
          createPlayerEvent(
            "updated",
            { playerId, changes: Object.keys(fields) },
            meta,
          ),
        );
      }

      return toSquadPlayer(updated);
    });
  }
}

export async function getSquadPlayerService(): Promise<SquadPlayerService> {
  return new SquadPlayerService(await getDatabaseClient());
}
