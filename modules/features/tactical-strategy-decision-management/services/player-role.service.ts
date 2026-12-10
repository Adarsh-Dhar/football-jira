import { getDatabaseClient } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { GamePlanRepository } from "../repositories/game-plan.repository.ts";
import {
  PlayerRoleRepository,
  toPlayerRole,
} from "../repositories/player-role.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  gamePlanNotFound,
  playerRoleNotFound,
  playerRoleDuplicate,
  playerRolePlanNotEditable,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createPlayerRoleEvent } from "../events/index.ts";
import { domainEventMeta, paginatedResult } from "../utils/index.ts";

export interface PlayerRoleListQuery {
  gamePlanId?: string;
  playerId?: string;
  role?: string;
  page?: number;
  pageSize?: number;
}

export interface CreatePlayerRoleInput {
  gamePlanId: string;
  playerId: string;
  role: string;
}

export interface UpdatePlayerRoleInput {
  gamePlanId?: string;
  playerId?: string;
  role?: string;
}

export class PlayerRoleService {
  private readonly roles: PlayerRoleRepository;
  private readonly plans: GamePlanRepository;

  constructor(private readonly db: SqlClient) {
    this.roles = new PlayerRoleRepository(db);
    this.plans = new GamePlanRepository(db);
  }

  async list(clubId: string, query: PlayerRoleListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    const { rows, total } = await this.roles.list(clubId, {
      gamePlanId: query.gamePlanId,
      playerId: query.playerId,
      role: query.role,
      page,
      limit,
    });

    return paginatedResult(rows.map(toPlayerRole), total, page, limit);
  }

  async get(clubId: string, roleId: string) {
    const row = await this.roles.findById(clubId, roleId);
    if (!row) {
      throw playerRoleNotFound(roleId);
    }
    return toPlayerRole(row);
  }

  /** Game plans in 'archived' status can no longer take role changes. */
  private async assertEditablePlan(
    clubId: string,
    gamePlanId: string,
  ) {
    const plan = await this.plans.findById(clubId, gamePlanId);
    if (!plan) {
      throw gamePlanNotFound(gamePlanId);
    }
    if (plan.status === "archived") {
      throw playerRolePlanNotEditable({ gamePlanId });
    }
    return plan;
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreatePlayerRoleInput,
    correlationId?: string,
  ) {
    await this.assertEditablePlan(clubId, input.gamePlanId);

    const duplicate = await this.roles.findByGamePlanAndPlayer(
      clubId,
      input.gamePlanId,
      input.playerId,
    );
    if (duplicate) {
      throw playerRoleDuplicate({
        gamePlanId: input.gamePlanId,
        playerId: input.playerId,
      });
    }

    const role = await this.roles.create({
      clubId,
      gamePlanId: input.gamePlanId,
      playerId: input.playerId,
      role: input.role,
    });

    await new EventOutboxWriter(this.db).append(
      createPlayerRoleEvent(
        "created",
        toPlayerRole(role),
        domainEventMeta(clubId, actorId, "player_role", role.id, correlationId),
      ),
    );

    return toPlayerRole(role);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    roleId: string,
    fields: UpdatePlayerRoleInput,
    correlationId?: string,
  ) {
    const existing = await this.roles.findById(clubId, roleId);
    if (!existing) {
      throw playerRoleNotFound(roleId);
    }

    const targetPlanId = fields.gamePlanId ?? existing.game_plan_id;
    const targetPlayerId = fields.playerId ?? existing.player_id;
    await this.assertEditablePlan(clubId, targetPlanId);

    const duplicate = await this.roles.findByGamePlanAndPlayer(
      clubId,
      targetPlanId,
      targetPlayerId,
    );
    if (duplicate && duplicate.id !== roleId) {
      throw playerRoleDuplicate({
        gamePlanId: targetPlanId,
        playerId: targetPlayerId,
      });
    }

    const updated = await this.roles.update(clubId, roleId, {
      gamePlanId: fields.gamePlanId,
      playerId: fields.playerId,
      role: fields.role,
    });
    if (!updated) {
      throw playerRoleNotFound(roleId);
    }

    await new EventOutboxWriter(this.db).append(
      createPlayerRoleEvent(
        "updated",
        { roleId, changes: Object.keys(fields) },
        domainEventMeta(clubId, actorId, "player_role", roleId, correlationId),
      ),
    );

    return toPlayerRole(updated);
  }
}

export async function getPlayerRoleService(): Promise<PlayerRoleService> {
  return new PlayerRoleService(await getDatabaseClient());
}
