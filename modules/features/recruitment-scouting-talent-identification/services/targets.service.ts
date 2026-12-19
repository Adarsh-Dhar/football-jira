import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  TargetsRepository,
  toTargets,
} from "../repositories/targets.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  targetsNotFound,
  targetsInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createTargetsEvent, targetsEventNames } from "../events/index.ts";
import {
  TARGETS_STATUSES,
  TARGETS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface TargetsProfileInput {
  dateOfBirth?: string;
  nationality?: string;
  preferredFoot?: string;
  heightCm?: number;
  currentLeague?: string;
  profileUrl?: string;
}

export interface TargetsListQuery {
  status?: string;
  position?: string;
  currentClub?: string;
  search?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateTargetsInput extends TargetsProfileInput {
  title: string;
  position?: string;
  currentClub?: string;
  providerRef?: string;
}

export interface UpdateTargetsInput extends TargetsProfileInput {
  title?: string;
  position?: string;
  currentClub?: string;
  providerRef?: string;
  status?: string;
}


export class TargetsService {
  private readonly repo: TargetsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new TargetsRepository(db);
  }

  async list(clubId: string, query: TargetsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !TARGETS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown targets status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      position: query.position,
      currentClub: query.currentClub,
      search: query.search,
      page,
      limit,
    });

    return paginatedResult(rows.map(toTargets), total, page, limit);
  }

  async get(clubId: string, targetsId: string) {
    const row = await this.repo.findById(clubId, targetsId);
    if (!row) {
      throw targetsNotFound(targetsId);
    }
    return toTargets(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateTargetsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new TargetsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        title: input.title,
        position: input.position,
        currentClub: input.currentClub,
        providerRef: input.providerRef,
        dateOfBirth: input.dateOfBirth,
        nationality: input.nationality,
        preferredFoot: input.preferredFoot,
        heightCm: input.heightCm,
        currentLeague: input.currentLeague,
        profileUrl: input.profileUrl,
      });

      await outbox.append(
        createTargetsEvent(
          "created",
          toTargets(row),
          domainEventMeta(clubId, actorId, "targets", row.id, correlationId),
        ),
      );
      return row;
    });

    return toTargets(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    targetsId: string,
    fields: UpdateTargetsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, targetsId);
    if (!existing) {
      throw targetsNotFound(targetsId);
    }

    if (fields.status !== undefined) {
      if (!TARGETS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown targets status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          TARGETS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw targetsInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new TargetsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, targetsId, {
        title: fields.title,
        position: fields.position,
        currentClub: fields.currentClub,
        providerRef: fields.providerRef,
        dateOfBirth: fields.dateOfBirth,
        nationality: fields.nationality,
        preferredFoot: fields.preferredFoot,
        heightCm: fields.heightCm,
        currentLeague: fields.currentLeague,
        profileUrl: fields.profileUrl,
        status: fields.status,
      });
      if (!row) {
        throw targetsNotFound(targetsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "targets",
        targetsId,
        correlationId,
      );
      const mapped = toTargets(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createTargetsEvent(
            fields.status as keyof typeof targetsEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createTargetsEvent(
          "updated",
          { targetsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toTargets(updated);
  }

  /**
   * Link a signed recruit target to a real squad player. This is
   * the recruitment -> squad conversion point: once linked, the
   * target's squad_player_id feeds the Player 360 recruitment
   * history section. Guards: target must be 'signed', the squad
   * player must belong to the same club, and a squad player can
   * only be linked to one target.
   */
  async linkPlayer(
    clubId: string,
    actorId: string | undefined,
    targetId: string,
    squadPlayerId: string,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, targetId);
    if (!existing) {
      throw targetsNotFound(targetId);
    }
    if (existing.status !== "signed") {
      throw invalidInput(
        "Only a signed recruit target can be linked to a squad player",
      );
    }

    const playerCheck = await this.db.query<{ id: string }>(
      `SELECT * FROM squad_players
       WHERE club_id = $1 AND id = $2`,
      [clubId, squadPlayerId],
    );
    if (!playerCheck.rows[0]) {
      throw invalidInput(
        "The squad player does not belong to this club",
      );
    }

    const duplicate = await this.db.query<{ id: string }>(
      `SELECT * FROM recruit_targets
       WHERE club_id = $1 AND squad_player_id = $2 AND id <> $3`,
      [clubId, squadPlayerId, targetId],
    );
    if (duplicate.rows[0]) {
      throw invalidInput(
        "This squad player is already linked to another recruit target",
      );
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new TargetsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, targetId, {
        squadPlayerId,
      });
      if (!row) {
        throw targetsNotFound(targetId);
      }

      await outbox.append(
        createTargetsEvent(
          "updated",
          {
            targetsId: targetId,
            changes: ["squadPlayerId"],
            squadPlayerId,
          },
          domainEventMeta(
            clubId,
            actorId,
            "targets",
            targetId,
            correlationId,
          ),
        ),
      );

      return row;
    });

    return toTargets(updated);
  }

}

export async function getTargetsService(): Promise<TargetsService> {
  return new TargetsService(await getDatabaseClient());
}
