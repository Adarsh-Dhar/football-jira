import { randomUUID } from "node:crypto";

import {
  getDatabaseClient,
  withTransaction,
} from "../database/index.ts";
import type { SqlClient } from "../database/database.types.ts";
import {
  playerInvalidStatus,
  playerNotFound,
} from "../errors/index.ts";
import { HttpError } from "../errors/app-error.ts";
import {
  createConsentEvent,
  createGuardianEvent,
  createPlayerEvent,
} from "../events/index.ts";
import type { AuthPrincipal } from "../middleware/authenticate.ts";
import {
  PlayerRepository,
  toPlayer,
} from "../repositories/player.repository.ts";
import {
  GuardianRepository,
  toGuardian,
} from "../repositories/guardian.repository.ts";
import { ConsentRepository } from "../repositories/consent.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import { resolvePlayerScope } from "./player-scope.ts";

export const PLAYER_STATUSES = [
  "trial",
  "active",
  "inactive",
  "withdrawn",
  "graduated",
] as const;

export type PlayerStatus = (typeof PLAYER_STATUSES)[number];

/**
 * Allowed lifecycle moves. `withdrawn` and `graduated` are
 * terminal; `trial` players convert to `active` (or exit).
 */
const STATUS_TRANSITIONS: Record<PlayerStatus, readonly PlayerStatus[]> = {
  trial: ["active", "withdrawn"],
  active: ["inactive", "withdrawn", "graduated"],
  inactive: ["active", "withdrawn"],
  withdrawn: [],
  graduated: [],
};

export function isValidStatusTransition(
  from: string,
  to: string,
): boolean {
  if (from === to) {
    return true;
  }
  const allowed = STATUS_TRANSITIONS[from as PlayerStatus];
  return (
    allowed !== undefined &&
    allowed.includes(to as PlayerStatus)
  );
}

export interface PlayerListQuery {
  teamId?: string;
  status?: string;
  ageGroup?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export interface CreatePlayerInput {
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  gender?: string;
  status?: string;
  teamId?: string;
  guardian?: {
    firstName: string;
    lastName: string;
    email?: string;
    phone?: string;
    relationship: string;
    isPrimary?: boolean;
    canCollect?: boolean;
    canConsent?: boolean;
    contactPermissions?: string[];
  };
  consents?: {
    consentType: string;
    purpose?: string;
    version?: string;
    validUntil?: string;
  }[];
}

function domainEventMeta(
  clubId: string,
  actorId: string | undefined,
  aggregateType: string,
  aggregateId: string,
  correlationId?: string,
) {
  return {
    clubId,
    aggregateType,
    aggregateId,
    correlationId: correlationId ?? randomUUID(),
    actorId,
  };
}

function minusYearsUTC(date: Date, years: number): Date {
  const result = new Date(date);
  result.setUTCFullYear(result.getUTCFullYear() - years);
  return result;
}

function toIsoDateOnly(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/**
 * Resolve an age-group key (e.g. "U12") to an inclusive
 * date-of-birth range, using the seeded reference data.
 */
async function ageGroupDobRange(
  db: SqlClient,
  ageGroup: string,
): Promise<{ from: string; to: string }> {
  const result = await db.query<{
    attributes: { minAge?: number; maxAge?: number } | string;
  }>(
    `SELECT attributes FROM academy_reference_data
     WHERE domain = 'age_group' AND key = $1 AND active
     LIMIT 1`,
    [ageGroup],
  );

  const row = result.rows[0];
  const attributes =
    typeof row?.attributes === "string"
      ? (JSON.parse(row.attributes) as {
          minAge?: number;
          maxAge?: number;
        })
      : row?.attributes;

  if (
    !attributes ||
    typeof attributes.minAge !== "number" ||
    typeof attributes.maxAge !== "number"
  ) {
    throw new HttpError(400, `Unknown age group: ${ageGroup}`, {
      code: "validation_error",
    });
  }

  const today = new Date();
  // age >= minAge  =>  dob <= today - minAge years
  // age <= maxAge  =>  dob >  today - (maxAge + 1) years
  const to = minusYearsUTC(today, attributes.minAge);
  const from = new Date(
    minusYearsUTC(today, attributes.maxAge + 1).getTime() +
      24 * 60 * 60 * 1000,
  );

  return {
    from: toIsoDateOnly(from),
    to: toIsoDateOnly(to),
  };
}

export class PlayerService {
  private readonly players: PlayerRepository;
  private readonly guardians: GuardianRepository;
  private readonly consents: ConsentRepository;

  constructor(private readonly db: SqlClient) {
    this.players = new PlayerRepository(db);
    this.guardians = new GuardianRepository(db);
    this.consents = new ConsentRepository(db);
  }

  async list(
    clubId: string,
    principal: AuthPrincipal,
    query: PlayerListQuery,
  ) {
    const scope = await resolvePlayerScope(this.db, clubId, principal);

    if (scope.teamIds && scope.teamIds.length === 0) {
      return { data: [], meta: { total: 0, page: query.page ?? 1, limit: query.limit ?? 25 } };
    }

    const ageRange = query.ageGroup
      ? await ageGroupDobRange(this.db, query.ageGroup)
      : undefined;

    const { rows, total } = await this.players.list(clubId, {
      teamId: query.teamId,
      status: query.status,
      dateOfBirthFrom: ageRange?.from,
      dateOfBirthTo: ageRange?.to,
      guardianId: scope.guardianId,
      teamIds: scope.teamIds,
      search: query.search,
      page: query.page ?? 1,
      limit: query.limit ?? 25,
    });

    return {
      data: rows.map(toPlayer),
      meta: {
        total,
        page: query.page ?? 1,
        limit: query.limit ?? 25,
      },
    };
  }

  async get(clubId: string, playerId: string) {
    const row = await this.players.findById(clubId, playerId);
    if (!row) {
      throw playerNotFound(playerId);
    }
    return toPlayer(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreatePlayerInput,
    correlationId?: string,
  ) {
    const status = input.status ?? "active";
    if (!PLAYER_STATUSES.includes(status as PlayerStatus)) {
      throw new HttpError(400, `Unknown player status: ${status}`, {
        code: "validation_error",
      });
    }

    return withTransaction(this.db, async (tx) => {
      const repo = new PlayerRepository(tx);
      const guardianRepo = new GuardianRepository(tx);
      const consentRepo = new ConsentRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const player = await repo.create({
        clubId,
        firstName: input.firstName,
        lastName: input.lastName,
        dateOfBirth: input.dateOfBirth,
        gender: input.gender,
        status,
      });

      const meta = domainEventMeta(
        clubId,
        actorId,
        "player",
        player.id,
        correlationId,
      );

      await outbox.append(
        createPlayerEvent("created", toPlayer(player), meta),
      );

      if (input.guardian) {
        const guardian = await guardianRepo.create({
          clubId,
          firstName: input.guardian.firstName,
          lastName: input.guardian.lastName,
          email: input.guardian.email,
          phone: input.guardian.phone,
        });

        await outbox.append(
          createGuardianEvent("created", toGuardian(guardian), {
            clubId,
            aggregateType: "guardian",
            aggregateId: guardian.id,
            correlationId: meta.correlationId,
            actorId,
          }),
        );

        await guardianRepo.linkToPlayer({
          clubId,
          playerId: player.id,
          guardianId: guardian.id,
          relationship: input.guardian.relationship,
          isPrimary: input.guardian.isPrimary ?? true,
          canCollect: input.guardian.canCollect ?? true,
          canConsent: input.guardian.canConsent ?? true,
          contactPermissions: input.guardian.contactPermissions,
        });

        for (const consentInput of input.consents ?? []) {
          const consent = await consentRepo.create({
            clubId,
            playerId: player.id,
            guardianId: guardian.id,
            consentType: consentInput.consentType,
            purpose: consentInput.purpose,
            version: consentInput.version,
            validUntil: consentInput.validUntil,
          });
          await consentRepo.recordHistory({
            clubId,
            consent,
            action: "requested",
            actorId,
          });
          await outbox.append(
            createConsentEvent(
              "requested",
              {
                consentId: consent.id,
                playerId: player.id,
                guardianId: guardian.id,
                consentType: consent.consent_type,
              },
              {
                clubId,
                aggregateType: "consent",
                aggregateId: consent.id,
                correlationId: meta.correlationId,
                actorId,
              },
            ),
          );
        }
      }

      if (input.teamId) {
        const teamCheck = await tx.query<{ id: string }>(
          `SELECT id FROM academy_teams
           WHERE club_id = $1 AND id = $2`,
          [clubId, input.teamId],
        );
        if (!teamCheck.rows[0]) {
          throw new HttpError(404, "Team not found", {
            code: "not_found",
          });
        }
        await repo.assignToTeam({
          clubId,
          teamId: input.teamId,
          playerId: player.id,
        });
        await outbox.append(
          createPlayerEvent("teamAssigned", {
            playerId: player.id,
            teamId: input.teamId,
          }, meta),
        );
      }

      return toPlayer(player);
    });
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    playerId: string,
    fields: {
      firstName?: string;
      lastName?: string;
      dateOfBirth?: string;
      gender?: string;
    },
  ) {
    const existing = await this.players.findById(clubId, playerId);
    if (!existing) {
      throw playerNotFound(playerId);
    }

    const updated = await this.players.update(
      clubId,
      playerId,
      fields,
    );
    if (!updated) {
      throw playerNotFound(playerId);
    }

    const db = this.db;
    await new EventOutboxWriter(db).append(
      createPlayerEvent(
        "profileUpdated",
        { playerId, changes: Object.keys(fields) },
        domainEventMeta(
          clubId,
          actorId,
          "player",
          playerId,
        ),
      ),
    );

    return toPlayer(updated);
  }

  async updateStatus(
    clubId: string,
    actorId: string | undefined,
    playerId: string,
    status: string,
    reason?: string,
  ) {
    const existing = await this.players.findById(clubId, playerId);
    if (!existing) {
      throw playerNotFound(playerId);
    }

    if (!isValidStatusTransition(existing.status, status)) {
      throw playerInvalidStatus(existing.status, status);
    }

    if (existing.status === status) {
      return toPlayer(existing);
    }

    const updated = await this.players.updateStatus(
      clubId,
      playerId,
      status,
    );
    if (!updated) {
      throw playerNotFound(playerId);
    }

    await new EventOutboxWriter(this.db).append(
      createPlayerEvent(
        "statusChanged",
        {
          playerId,
          from: existing.status,
          to: status,
          reason,
        },
        domainEventMeta(clubId, actorId, "player", playerId),
      ),
    );

    return toPlayer(updated);
  }

  async getTeams(clubId: string, playerId: string) {
    const player = await this.players.findById(clubId, playerId);
    if (!player) {
      throw playerNotFound(playerId);
    }

    const memberships = await this.players.getPlayerTeams(
      clubId,
      playerId,
    );

    return memberships.map(({ team, membership }) => ({
      team: {
        id: team.id,
        name: team.name,
        ageGroup: team.age_group,
        category: team.category,
        season: team.season,
        status: team.status,
      },
      membership: {
        id: membership.id,
        jerseyNumber: membership.jersey_number,
        role: membership.role,
        joinedAt: membership.joined_at,
      },
    }));
  }

  async getHistory(clubId: string, playerId: string) {
    const player = await this.players.findById(clubId, playerId);
    if (!player) {
      throw playerNotFound(playerId);
    }

    const transitions = await this.players.getPlayerTransitions(
      clubId,
      playerId,
    );

    return transitions.map((row) => ({
      id: row.id,
      fromStage: row.from_stage,
      toStage: row.to_stage,
      status: row.status,
      rationale: row.rationale ?? undefined,
      effectiveDate: row.effective_date
        ? String(row.effective_date).slice(0, 10)
        : undefined,
      approvedAt:
        row.approved_at instanceof Date
          ? row.approved_at.toISOString()
          : (row.approved_at ?? undefined),
      createdAt:
        row.created_at instanceof Date
          ? row.created_at.toISOString()
          : String(row.created_at),
    }));
  }

  async getDevelopment(clubId: string, playerId: string) {
    const player = await this.players.findById(clubId, playerId);
    if (!player) {
      throw playerNotFound(playerId);
    }

    const { plans, goals } = await this.players.getPlayerDevelopment(
      clubId,
      playerId,
    );

    return {
      plans: plans.map((plan) => ({
        id: plan.id,
        title: plan.title,
        status: plan.status,
        periodStart: String(plan.period_start).slice(0, 10),
        periodEnd: String(plan.period_end).slice(0, 10),
        coachId: plan.coach_id ?? undefined,
        createdAt:
          plan.created_at instanceof Date
            ? plan.created_at.toISOString()
            : String(plan.created_at),
      })),
      goals: goals.map((goal) => ({
        id: goal.id,
        planId: goal.plan_id,
        category: goal.category,
        title: goal.title,
        status: goal.status,
        progress: goal.progress,
        targetDate: goal.target_date
          ? String(goal.target_date).slice(0, 10)
          : undefined,
      })),
    };
  }
}

export async function getPlayerService(): Promise<PlayerService> {
  return new PlayerService(await getDatabaseClient());
}
