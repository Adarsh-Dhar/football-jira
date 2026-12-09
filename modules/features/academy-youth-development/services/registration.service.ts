import { randomUUID } from "node:crypto";

import {
  getDatabaseClient,
  withTransaction,
} from "../database/index.ts";
import type { SqlClient } from "../database/database.types.ts";
import {
  ineligiblePlayer,
  incompleteRegistration,
  invalidRegistrationRenewal,
  playerNotFound,
  registrationNotFound,
} from "../errors/index.ts";
import { HttpError } from "../errors/app-error.ts";
import { createRegistrationEvent } from "../events/index.ts";
import { PlayerRepository } from "../repositories/player.repository.ts";
import {
  RegistrationRepository,
  toRegistration,
} from "../repositories/registration.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";

export interface RegistrationListQuery {
  playerId?: string;
  status?: string;
  season?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export interface CreateRegistrationInput {
  playerId: string;
  competitionId?: string;
  season?: string;
  details?: Record<string, unknown>;
}

function domainEventMeta(
  clubId: string,
  actorId: string | undefined,
  aggregateId: string,
  correlationId?: string,
) {
  return {
    clubId,
    aggregateType: "registration",
    aggregateId,
    correlationId: correlationId ?? randomUUID(),
    actorId,
  };
}

function currentSeason(): string {
  const now = new Date();
  const year = now.getUTCFullYear();
  const month = now.getUTCMonth();
  return month >= 6 ? `${year}-${year + 1}` : `${year - 1}-${year}`;
}

function nextSeason(season: string): string {
  const match = /^(\d{4})-(\d{4})$/.exec(season);
  if (!match) {
    const year = new Date().getUTCFullYear();
    return `${year}-${year + 1}`;
  }
  const start = Number(match[1]) + 1;
  return `${start}-${start + 1}`;
}

/** Season "2025-2026" ends 31 July 2026 (UK academic year). */
function seasonExpiry(season: string): string | null {
  const match = /^(\d{4})-(\d{4})$/.exec(season);
  if (!match) {
    return null;
  }
  return `${match[2]}-07-31`;
}

export class RegistrationService {
  private readonly registrations: RegistrationRepository;
  private readonly players: PlayerRepository;

  constructor(private readonly db: SqlClient) {
    this.registrations = new RegistrationRepository(db);
    this.players = new PlayerRepository(db);
  }

  async list(clubId: string, query: RegistrationListQuery) {
    const { rows, total } = await this.registrations.list(clubId, {
      playerId: query.playerId,
      status: query.status,
      season: query.season,
      search: query.search,
      page: query.page ?? 1,
      limit: query.limit ?? 25,
    });

    return {
      data: rows.map(toRegistration),
      meta: {
        total,
        page: query.page ?? 1,
        limit: query.limit ?? 25,
      },
    };
  }

  async get(clubId: string, registrationId: string) {
    const row = await this.registrations.findById(
      clubId,
      registrationId,
    );
    if (!row) {
      throw registrationNotFound(registrationId);
    }
    return toRegistration(row);
  }

  private async resolveCategory(
    clubId: string,
    playerId: string,
    details?: Record<string, unknown>,
  ): Promise<string> {
    const fromDetails = details?.category;
    if (typeof fromDetails === "string" && fromDetails) {
      return fromDetails;
    }

    const team = await this.db.query<{ category: string }>(
      `SELECT t.category FROM team_players tp
       JOIN academy_teams t
         ON t.id = tp.team_id AND t.club_id = tp.club_id
       WHERE tp.club_id = $1 AND tp.player_id = $2
         AND tp.left_at IS NULL
       ORDER BY t.season DESC
       LIMIT 1`,
      [clubId, playerId],
    );
    return team.rows[0]?.category ?? "academy";
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateRegistrationInput,
    correlationId?: string,
  ) {
    const player = await this.players.findById(clubId, input.playerId);
    if (!player) {
      throw playerNotFound(input.playerId);
    }
    if (player.status === "withdrawn") {
      throw ineligiblePlayer(input.playerId, "player is withdrawn");
    }

    const season = input.season ?? currentSeason();
    const category = await this.resolveCategory(
      clubId,
      input.playerId,
      input.details,
    );

    const existing =
      await this.registrations.findByPlayerSeasonCategory(
        clubId,
        input.playerId,
        season,
        category,
      );
    if (existing) {
      throw new HttpError(
        409,
        "Player already has a registration for this season and category",
        { code: "conflict", details: { registrationId: existing.id } },
      );
    }

    const registration = await withTransaction(this.db, async (tx) => {
      const repo = new RegistrationRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        playerId: input.playerId,
        season,
        category,
        competitionId: input.competitionId,
        details: input.details,
      });

      await outbox.append(
        createRegistrationEvent(
          "created",
          toRegistration(row),
          domainEventMeta(
            clubId,
            actorId,
            row.id,
            correlationId,
          ),
        ),
      );
      return row;
    });

    return toRegistration(registration);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    registrationId: string,
    fields: {
      season?: string;
      competitionId?: string;
      details?: Record<string, unknown>;
    },
  ) {
    const existing = await this.registrations.findById(
      clubId,
      registrationId,
    );
    if (!existing) {
      throw registrationNotFound(registrationId);
    }
    if (!["draft", "rejected", "withdrawn"].includes(existing.status)) {
      throw new HttpError(
        400,
        `Cannot edit a registration in status '${existing.status}'`,
        { code: "validation_error" },
      );
    }

    const updated = await this.registrations.update(
      clubId,
      registrationId,
      fields,
    );
    if (!updated) {
      throw registrationNotFound(registrationId);
    }

    await new EventOutboxWriter(this.db).append(
      createRegistrationEvent(
        "eligibilityChanged",
        { registrationId, changes: Object.keys(fields) },
        domainEventMeta(clubId, actorId, registrationId),
      ),
    );

    return toRegistration(updated);
  }

  async submit(
    clubId: string,
    actorId: string | undefined,
    registrationId: string,
    correlationId?: string,
  ) {
    const existing = await this.registrations.findById(
      clubId,
      registrationId,
    );
    if (!existing) {
      throw registrationNotFound(registrationId);
    }
    if (existing.status !== "draft") {
      throw new HttpError(
        400,
        `Cannot submit a registration in status '${existing.status}'`,
        { code: "validation_error" },
      );
    }

    const missing: string[] = [];
    if (!existing.season) {
      missing.push("season");
    }
    if (!existing.category) {
      missing.push("category");
    }
    if (missing.length > 0) {
      throw incompleteRegistration(missing);
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new RegistrationRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.update(clubId, registrationId, {
        status: "submitted",
        submittedAt: new Date().toISOString(),
      });
      if (!row) {
        throw registrationNotFound(registrationId);
      }

      await outbox.append(
        createRegistrationEvent(
          "submitted",
          toRegistration(row),
          domainEventMeta(
            clubId,
            actorId,
            registrationId,
            correlationId,
          ),
        ),
      );
      return row;
    });

    return toRegistration(updated);
  }

  async approve(
    clubId: string,
    actorId: string | undefined,
    registrationId: string,
    correlationId?: string,
  ) {
    const existing = await this.registrations.findById(
      clubId,
      registrationId,
    );
    if (!existing) {
      throw registrationNotFound(registrationId);
    }
    if (!["submitted", "under_review", "draft"].includes(existing.status)) {
      throw new HttpError(
        400,
        `Cannot approve a registration in status '${existing.status}'`,
        { code: "validation_error" },
      );
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new RegistrationRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.update(clubId, registrationId, {
        status: "approved",
        approvedBy: actorId ?? null,
        approvedAt: new Date().toISOString(),
      });
      if (!row) {
        throw registrationNotFound(registrationId);
      }

      await outbox.append(
        createRegistrationEvent(
          "approved",
          toRegistration(row),
          domainEventMeta(
            clubId,
            actorId,
            registrationId,
            correlationId,
          ),
        ),
      );
      return row;
    });

    return toRegistration(updated);
  }

  async reject(
    clubId: string,
    actorId: string | undefined,
    registrationId: string,
    reason: string,
    correlationId?: string,
  ) {
    const existing = await this.registrations.findById(
      clubId,
      registrationId,
    );
    if (!existing) {
      throw registrationNotFound(registrationId);
    }
    if (existing.status === "approved") {
      throw new HttpError(
        400,
        "Cannot reject an approved registration",
        { code: "validation_error" },
      );
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new RegistrationRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.update(clubId, registrationId, {
        status: "rejected",
        rejectionReason: reason,
      });
      if (!row) {
        throw registrationNotFound(registrationId);
      }

      await outbox.append(
        createRegistrationEvent(
          "rejected",
          { ...toRegistration(row), reason },
          domainEventMeta(
            clubId,
            actorId,
            registrationId,
            correlationId,
          ),
        ),
      );
      return row;
    });

    return toRegistration(updated);
  }

  async renew(
    clubId: string,
    actorId: string | undefined,
    registrationId: string,
    correlationId?: string,
  ) {
    const existing = await this.registrations.findById(
      clubId,
      registrationId,
    );
    if (!existing) {
      throw registrationNotFound(registrationId);
    }
    if (!["approved", "expired"].includes(existing.status)) {
      throw invalidRegistrationRenewal(registrationId);
    }

    const newSeason = nextSeason(existing.season);
    const dupe =
      await this.registrations.findByPlayerSeasonCategory(
        clubId,
        existing.player_id,
        newSeason,
        existing.category,
      );
    if (dupe) {
      throw new HttpError(
        409,
        "Player already has a registration for the next season",
        { code: "conflict", details: { registrationId: dupe.id } },
      );
    }

    const renewed = await withTransaction(this.db, async (tx) => {
      const repo = new RegistrationRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        playerId: existing.player_id,
        season: newSeason,
        category: existing.category,
        competitionId: existing.competition_id ?? undefined,
        details: existing.details,
        feeAmount:
          existing.fee_amount === null
            ? undefined
            : Number(existing.fee_amount),
      });

      await repo.update(clubId, registrationId, {
        status: "expired",
      });

      await outbox.append(
        createRegistrationEvent(
          "renewed",
          {
            registrationId: row.id,
            renewedFrom: registrationId,
            season: newSeason,
          },
          domainEventMeta(
            clubId,
            actorId,
            row.id,
            correlationId,
          ),
        ),
      );
      return row;
    });

    return toRegistration(renewed);
  }

  async getExpiry(clubId: string, registrationId: string) {
    const registration = await this.get(clubId, registrationId);
    const expiresAt = seasonExpiry(registration.season);
    const expiryDate = expiresAt ? new Date(expiresAt) : null;
    const daysRemaining = expiryDate
      ? Math.ceil(
          (expiryDate.getTime() - Date.now()) /
            (24 * 60 * 60 * 1000),
        )
      : null;

    return {
      registrationId,
      season: registration.season,
      expiresAt,
      daysRemaining,
      expired:
        daysRemaining !== null ? daysRemaining < 0 : null,
    };
  }

  async checkEligibility(
    clubId: string,
    query: { competitionId: string; asOf?: string },
  ) {
    const [activeResult, duplicateResult] = await Promise.all([
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM academy_players
         WHERE club_id = $1 AND status IN ('active', 'trial')`,
        [clubId],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM registrations r
         JOIN academy_players p ON p.id = r.player_id
         WHERE r.club_id = $1 AND r.competition_id = $2
           AND r.status = 'approved'`,
        [clubId, query.competitionId],
      ),
    ]);

    const eligiblePlayers = Number(activeResult.rows[0]?.count ?? 0);
    const alreadyRegistered = Number(
      duplicateResult.rows[0]?.count ?? 0,
    );

    const reasons: string[] = [];
    if (eligiblePlayers === 0) {
      reasons.push("no_active_players");
    }

    return {
      competitionId: query.competitionId,
      asOf: query.asOf ?? new Date().toISOString().slice(0, 10),
      eligible: reasons.length === 0,
      eligiblePlayers,
      alreadyRegistered,
      reasons,
    };
  }

  async reconcile(
    clubId: string,
    actorId: string | undefined,
    registrationId: string,
    correlationId?: string,
  ) {
    const registration = await this.get(clubId, registrationId);

    // Reconcile fee status against recorded amount: an
    // approved registration with a fee still 'unpaid' is
    // flagged so finance follow-up can pick it up.
    const needsAttention =
      registration.status === "approved" &&
      (registration.feeAmount ?? 0) > 0 &&
      registration.feeStatus === "unpaid";

    await new EventOutboxWriter(this.db).append(
      createRegistrationEvent(
        "eligibilityChanged",
        {
          registrationId,
          reconciled: true,
          needsAttention,
        },
        domainEventMeta(clubId, actorId, registrationId, correlationId),
      ),
    );

    return {
      ...registration,
      reconciliation: {
        checkedAt: new Date().toISOString(),
        needsAttention,
      },
    };
  }
}

export async function getRegistrationService(): Promise<RegistrationService> {
  return new RegistrationService(await getDatabaseClient());
}
