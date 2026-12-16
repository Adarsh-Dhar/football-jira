import { getDatabaseClient } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  SquadMembershipRepository,
  toSquadMembership,
} from "../repositories/membership.repository.ts";
import { SquadRepository } from "../repositories/squad.repository.ts";
import { SquadPlayerRepository } from "../repositories/player.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  membershipNotFound,
  membershipInvalidStatus,
  membershipAlreadyActive,
  membershipSquadNotActive,
  membershipPlayerNotActive,
  squadNotFound,
  playerNotFound,
  invalidInput,
} from "../errors/index.ts";
import { createMembershipEvent } from "../events/index.ts";
import {
  MEMBERSHIP_STATUSES,
  MEMBERSHIP_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
  todayIso,
} from "../utils/index.ts";

export interface SquadMembershipListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateSquadMembershipInput {
  squadId: string;
  playerId: string;
  joinedOn?: string;
  depthOrder?: number;
}

export interface UpdateSquadMembershipInput {
  joinedOn?: string;
  depthOrder?: number;
  status?: string;
}

function assertValidDepthOrder(depthOrder: number | undefined): void {
  if (
    depthOrder !== undefined &&
    (!Number.isInteger(depthOrder) || depthOrder < 0)
  ) {
    throw invalidInput(
      `depthOrder must be a non-negative integer, got: ${depthOrder}`,
    );
  }
}

export class SquadMembershipService {
  private readonly memberships: SquadMembershipRepository;
  private readonly squads: SquadRepository;
  private readonly players: SquadPlayerRepository;

  constructor(private readonly db: SqlClient) {
    this.memberships = new SquadMembershipRepository(db);
    this.squads = new SquadRepository(db);
    this.players = new SquadPlayerRepository(db);
  }

  async list(clubId: string, query: SquadMembershipListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (
      query.status &&
      !MEMBERSHIP_STATUSES.includes(query.status as never)
    ) {
      throw invalidInput(`Unknown membership status: ${query.status}`);
    }

    const { rows, total } = await this.memberships.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(
      rows.map(toSquadMembership),
      total,
      page,
      limit,
    );
  }

  async get(clubId: string, membershipId: string) {
    const row = await this.memberships.findById(clubId, membershipId);
    if (!row) {
      throw membershipNotFound(membershipId);
    }
    return toSquadMembership(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateSquadMembershipInput,
    correlationId?: string,
  ) {
    const squad = await this.squads.findById(clubId, input.squadId);
    if (!squad) {
      throw squadNotFound(input.squadId);
    }
    if (squad.status !== "active") {
      throw membershipSquadNotActive({
        squadId: squad.id,
        status: squad.status,
      });
    }

    const player = await this.players.findById(clubId, input.playerId);
    if (!player) {
      throw playerNotFound(input.playerId);
    }
    if (player.status !== "active") {
      throw membershipPlayerNotActive({
        playerId: player.id,
        status: player.status,
      });
    }

    const existing =
      await this.memberships.findActiveBySquadAndPlayer(
        clubId,
        input.squadId,
        input.playerId,
      );
    if (existing) {
      throw membershipAlreadyActive({
        squadId: input.squadId,
        playerId: input.playerId,
      });
    }

    assertValidDepthOrder(input.depthOrder);

    const membership = await this.memberships.create({
      clubId,
      squadId: input.squadId,
      playerId: input.playerId,
      joinedOn: input.joinedOn ?? todayIso(),
      depthOrder: input.depthOrder,
    });

    await new EventOutboxWriter(this.db).append(
      createMembershipEvent(
        "joined",
        toSquadMembership(membership),
        domainEventMeta(
          clubId,
          actorId,
          "membership",
          membership.id,
          correlationId,
        ),
      ),
    );

    return toSquadMembership(membership);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    membershipId: string,
    fields: UpdateSquadMembershipInput,
    correlationId?: string,
  ) {
    const existing = await this.memberships.findById(
      clubId,
      membershipId,
    );
    if (!existing) {
      throw membershipNotFound(membershipId);
    }

    assertValidDepthOrder(fields.depthOrder);

    if (fields.status !== undefined) {
      if (
        !MEMBERSHIP_STATUSES.includes(fields.status as never)
      ) {
        throw invalidInput(
          `Unknown membership status: ${fields.status}`,
        );
      }
      if (
        fields.status !== existing.status &&
        !isValidTransition(
          MEMBERSHIP_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw membershipInvalidStatus({
          from: existing.status,
          to: fields.status,
        });
      }
    }

    const updated = await this.memberships.update(
      clubId,
      membershipId,
      {
        joinedOn: fields.joinedOn,
        depthOrder: fields.depthOrder,
        status: fields.status,
      },
    );
    if (!updated) {
      throw membershipNotFound(membershipId);
    }

    const meta = domainEventMeta(
      clubId,
      actorId,
      "membership",
      membershipId,
      correlationId,
    );
    const outbox = new EventOutboxWriter(this.db);

    if (fields.status === "ended" && existing.status !== "ended") {
      await outbox.append(
        createMembershipEvent("ended", toSquadMembership(updated), meta),
      );
    } else if (
      fields.status === "active" &&
      existing.status !== "active"
    ) {
      await outbox.append(
        createMembershipEvent("joined", toSquadMembership(updated), meta),
      );
    } else {
      await outbox.append(
        createMembershipEvent(
          "updated",
          { membershipId, changes: Object.keys(fields) },
          meta,
        ),
      );
    }

    return toSquadMembership(updated);
  }
}

export async function getSquadMembershipService(): Promise<SquadMembershipService> {
  return new SquadMembershipService(await getDatabaseClient());
}
