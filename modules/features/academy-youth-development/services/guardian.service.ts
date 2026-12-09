import { randomUUID } from "node:crypto";

import { getDatabaseClient } from "../database/index.ts";
import type { SqlClient } from "../database/database.types.ts";
import {
  guardianNotFound,
  playerNotFound,
} from "../errors/index.ts";
import { HttpError } from "../errors/app-error.ts";
import {
  createGuardianEvent,
} from "../events/index.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  GuardianRepository,
  toGuardian,
  toPlayerGuardianLink,
} from "../repositories/guardian.repository.ts";
import { PlayerRepository } from "../repositories/player.repository.ts";

function eventMeta(
  clubId: string,
  actorId: string | undefined,
  aggregateId: string,
) {
  return {
    clubId,
    aggregateType: "guardian",
    aggregateId,
    correlationId: randomUUID(),
    actorId,
  };
}

export class GuardianService {
  private readonly guardians: GuardianRepository;
  private readonly players: PlayerRepository;

  constructor(private readonly db: SqlClient) {
    this.guardians = new GuardianRepository(db);
    this.players = new PlayerRepository(db);
  }

  async list(
    clubId: string,
    query: { search?: string; page?: number; limit?: number },
  ) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 25;
    const { rows, total } = await this.guardians.list(clubId, {
      search: query.search,
      page,
      limit,
    });

    return {
      data: rows.map(toGuardian),
      meta: { total, page, limit },
    };
  }

  async get(clubId: string, guardianId: string) {
    const row = await this.guardians.findById(clubId, guardianId);
    if (!row) {
      throw guardianNotFound(guardianId);
    }
    return toGuardian(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: {
      firstName: string;
      lastName: string;
      email?: string;
      phone?: string;
    },
  ) {
    const guardian = await this.guardians.create({
      clubId,
      userId: actorId,
      ...input,
    });

    await new EventOutboxWriter(this.db).append(
      createGuardianEvent(
        "created",
        toGuardian(guardian),
        eventMeta(clubId, actorId, guardian.id),
      ),
    );

    return toGuardian(guardian);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    guardianId: string,
    fields: {
      firstName?: string;
      lastName?: string;
      email?: string;
      phone?: string;
    },
  ) {
    const existing = await this.guardians.findById(
      clubId,
      guardianId,
    );
    if (!existing) {
      throw guardianNotFound(guardianId);
    }

    const updated = await this.guardians.update(
      clubId,
      guardianId,
      fields,
    );
    if (!updated) {
      throw guardianNotFound(guardianId);
    }

    await new EventOutboxWriter(this.db).append(
      createGuardianEvent(
        "updated",
        { guardianId, changes: Object.keys(fields) },
        eventMeta(clubId, actorId, guardianId),
      ),
    );

    return toGuardian(updated);
  }

  async linkToPlayer(
    clubId: string,
    actorId: string | undefined,
    guardianId: string,
    input: {
      playerId: string;
      relationship: string;
      contactPermissions?: string[];
    },
  ) {
    const [guardian, player] = await Promise.all([
      this.guardians.findById(clubId, guardianId),
      this.players.findById(clubId, input.playerId),
    ]);

    if (!guardian) {
      throw guardianNotFound(guardianId);
    }
    if (!player) {
      throw playerNotFound(input.playerId);
    }

    const existing = await this.guardians.getRelationship({
      clubId,
      playerId: input.playerId,
      guardianId,
      activeOnly: true,
    });

    const link = await this.guardians.linkToPlayer({
      clubId,
      playerId: input.playerId,
      guardianId,
      relationship: input.relationship,
      isPrimary: !existing?.is_primary,
      contactPermissions: input.contactPermissions,
    });

    await new EventOutboxWriter(this.db).append(
      createGuardianEvent(
        existing ? "updated" : "linkedToPlayer",
        {
          guardianId,
          playerId: input.playerId,
          relationship: input.relationship,
        },
        {
          ...eventMeta(clubId, actorId, guardianId),
          aggregateType: "player_guardian",
          aggregateId: link.id,
        },
      ),
    );

    return toPlayerGuardianLink(link);
  }

  async unlinkFromPlayer(
    clubId: string,
    actorId: string | undefined,
    guardianId: string,
    playerId: string,
  ) {
    const removed = await this.guardians.unlinkFromPlayer({
      clubId,
      playerId,
      guardianId,
    });

    if (!removed) {
      throw new HttpError(
        404,
        "Active guardian-player relationship not found",
        { code: "not_found" },
      );
    }

    await new EventOutboxWriter(this.db).append(
      createGuardianEvent(
        "unlinkedFromPlayer",
        { guardianId, playerId },
        {
          ...eventMeta(clubId, actorId, guardianId),
          aggregateType: "player_guardian",
          aggregateId: playerId,
        },
      ),
    );

    return { unlinked: true };
  }

  async getPlayers(clubId: string, guardianId: string) {
    const guardian = await this.guardians.findById(
      clubId,
      guardianId,
    );
    if (!guardian) {
      throw guardianNotFound(guardianId);
    }

    const rows = await this.guardians.getGuardianPlayers(
      clubId,
      guardianId,
    );

    return rows.map(({ link, player }) => ({
      link: toPlayerGuardianLink(link),
      player: {
        id: player.id,
        firstName: player.first_name,
        lastName: player.last_name,
        status: player.status,
        dateOfBirth: String(player.date_of_birth).slice(0, 10),
      },
    }));
  }

  /**
   * Register (or re-activate) a push device token for a guardian.
   * Upserts on (club_id, token) so re-installs and token
   * rotation update the same row.
   */
  async registerDevice(
    clubId: string,
    guardianId: string,
    input: { token: string; platform: "ios" | "android" | "web" },
  ) {
    const guardian = await this.guardians.findById(
      clubId,
      guardianId,
    );
    if (!guardian) {
      throw guardianNotFound(guardianId);
    }
    const result = await this.db.query<{
      id: string;
      platform: string;
      active: boolean;
    }>(
      `INSERT INTO guardian_device_tokens
         (club_id, guardian_id, token, platform)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (club_id, token)
       DO UPDATE SET guardian_id = EXCLUDED.guardian_id,
                     active = true,
                     last_seen_at = now()
       RETURNING id, platform, active`,
      [clubId, guardianId, input.token, input.platform],
    );
    return result.rows[0];
  }

  async updateContactPreferences(
    clubId: string,
    actorId: string | undefined,
    guardianId: string,
    playerId: string | undefined,
    contactPermissions: string[],
  ) {
    if (!playerId) {
      const rows =
        await this.guardians.updateContactPermissionsForGuardian({
          clubId,
          guardianId,
          contactPermissions,
        });

      if (rows.length === 0) {
        throw new HttpError(
          404,
          "No active guardian-player relationships found",
          { code: "not_found" },
        );
      }

      await new EventOutboxWriter(this.db).append(
        createGuardianEvent(
          "updated",
          { guardianId, contactPermissions },
          eventMeta(clubId, actorId, guardianId),
        ),
      );

      return rows.map(toPlayerGuardianLink);
    }

    const updated = await this.guardians.updateContactPermissions({
      clubId,
      playerId,
      guardianId,
      contactPermissions,
    });

    if (!updated) {
      throw new HttpError(
        404,
        "Active guardian-player relationship not found",
        { code: "not_found" },
      );
    }

    await new EventOutboxWriter(this.db).append(
      createGuardianEvent(
        "updated",
        { guardianId, playerId, contactPermissions },
        {
          ...eventMeta(clubId, actorId, guardianId),
          aggregateType: "player_guardian",
          aggregateId: updated.id,
        },
      ),
    );

    return toPlayerGuardianLink(updated);
  }
}

export async function getGuardianService(): Promise<GuardianService> {
  return new GuardianService(await getDatabaseClient());
}
