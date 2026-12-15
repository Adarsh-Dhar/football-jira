import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  SuspensionRepository,
  toSuspension,
} from "../repositories/suspension.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import { suspensionNotFound, suspensionInvalidTransition } from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createSuspensionEvent } from "../events/index.ts";
import {
  assertSquadPlayerExists,
  DomainReferenceError,
} from "../../../shared/domain-references/index.ts";
import { acquireEligibilityLocks } from "../../../shared/eligibility/matchday-eligibility.ts";
import {
  SUSPENSION_STATUSES,
  SUSPENSION_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface SuspensionListQuery {
  playerId?: string;
  competition?: string;
  status?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateSuspensionInput {
  playerId: string;
  competition: string;
  competitionId?: string | null;
  reason: string;
  matchesBanned: number;
  startsOn?: string | null;
  endsOn?: string | null;
}

export interface UpdateSuspensionInput {
  playerId?: string;
  competition?: string;
  competitionId?: string | null;
  reason?: string;
  matchesBanned?: number;
  startsOn?: string | null;
  endsOn?: string | null;
  status?: string;
}

export class SuspensionService {
  private readonly suspensions: SuspensionRepository;

  constructor(private readonly db: SqlClient) {
    this.suspensions = new SuspensionRepository(db);
  }

  private assertStatus(status: string) {
    if (
      !SUSPENSION_STATUSES.includes(
        status as (typeof SUSPENSION_STATUSES)[number],
      )
    ) {
      throw invalidInput(`Unknown suspension status: ${status}`);
    }
  }

  async list(clubId: string, query: SuspensionListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status) {
      this.assertStatus(query.status);
    }

    const { rows, total } = await this.suspensions.list(clubId, {
      playerId: query.playerId,
      competition: query.competition,
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toSuspension), total, page, limit);
  }

  async get(clubId: string, suspensionId: string) {
    const row = await this.suspensions.findById(clubId, suspensionId);
    if (!row) {
      throw suspensionNotFound(suspensionId);
    }
    return toSuspension(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateSuspensionInput,
    correlationId?: string,
  ) {
    if (
      !Number.isInteger(input.matchesBanned) ||
      input.matchesBanned < 1
    ) {
      throw invalidInput(
        "matchesBanned must be a positive integer",
      );
    }

    try {
      await assertSquadPlayerExists(this.db, clubId, input.playerId);
    } catch (error) {
      if (error instanceof DomainReferenceError) {
        throw invalidInput(error.message);
      }
      throw error;
    }

    const suspension = await withTransaction(this.db, async (tx) => {
      const repo = new SuspensionRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      // Serialise against selection writers: a suspension must not
      // commit between an eligibility check and a team-sheet write.
      await acquireEligibilityLocks(tx, clubId, [input.playerId]);
      const row = await repo.create({
        clubId,
        playerId: input.playerId,
        competition: input.competition,
        competitionId: input.competitionId,
        reason: input.reason,
        matchesBanned: input.matchesBanned,
        startsOn: input.startsOn,
        endsOn: input.endsOn,
        status: "pending",
      });

      const meta = domainEventMeta(
        clubId,
        actorId,
        "suspension",
        row.id,
        correlationId,
      );
      await outbox.append(
        createSuspensionEvent("created", toSuspension(row), meta),
      );
      return row;
    });

    return toSuspension(suspension);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    suspensionId: string,
    fields: UpdateSuspensionInput,
    correlationId?: string,
  ) {
    const existing = await this.suspensions.findById(
      clubId,
      suspensionId,
    );
    if (!existing) {
      throw suspensionNotFound(suspensionId);
    }

    // Descriptive fields are frozen once the suspension leaves
    // the pending review state.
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

    const editingFields =
      fields.playerId !== undefined ||
      fields.competition !== undefined ||
      fields.competitionId !== undefined ||
      fields.reason !== undefined ||
      fields.matchesBanned !== undefined ||
      fields.startsOn !== undefined ||
      fields.endsOn !== undefined;
    if (editingFields && existing.status !== "pending") {
      throw suspensionInvalidTransition({
        reason: `Suspension is ${existing.status}`,
      });
    }

    if (fields.matchesBanned !== undefined) {
      if (
        !Number.isInteger(fields.matchesBanned) ||
        fields.matchesBanned < 1
      ) {
        throw invalidInput(
          "matchesBanned must be a positive integer",
        );
      }
    }

    if (fields.status !== undefined) {
      this.assertStatus(fields.status);
      if (fields.status !== existing.status) {
        if (
          !isValidTransition(
            SUSPENSION_STATUS_TRANSITIONS,
            existing.status,
            fields.status,
          )
        ) {
          throw suspensionInvalidTransition({
            from: existing.status,
            to: fields.status,
          });
        }
      }
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new SuspensionRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      // Lock every player whose eligibility this write can change:
      // the current owner and, when reassigned, the new one.
      await acquireEligibilityLocks(tx, clubId, [
        existing.player_id,
        fields.playerId,
      ]);
      const row = await repo.update(clubId, suspensionId, {
        playerId: fields.playerId,
        competition: fields.competition,
        competitionId: fields.competitionId,
        reason: fields.reason,
        matchesBanned: fields.matchesBanned,
        startsOn: fields.startsOn,
        endsOn: fields.endsOn,
        status: fields.status,
      });
      if (!row) {
        throw suspensionNotFound(suspensionId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "suspension",
        suspensionId,
        correlationId,
      );
      const mapped = toSuspension(row);

      if (fields.status && fields.status !== existing.status) {
        const eventKey =
          fields.status === "active"
            ? "activated"
            : fields.status === "served"
              ? "served"
              : fields.status === "overturned"
                ? "overturned"
                : "updated";
        await outbox.append(
          createSuspensionEvent(eventKey, mapped, {
            ...meta,
            causationId: meta.correlationId,
          }),
        );
      } else {
        await outbox.append(
          createSuspensionEvent(
            "updated",
            { suspensionId, changes: Object.keys(fields) },
            meta,
          ),
        );
      }

      return row;
    });

    return toSuspension(updated);
  }
}

export async function getSuspensionService(): Promise<SuspensionService> {
  return new SuspensionService(await getDatabaseClient());
}
