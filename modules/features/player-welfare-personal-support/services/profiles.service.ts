import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  ProfilesRepository,
  toProfiles,
} from "../repositories/profiles.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  profilesNotFound,
  profilesInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createProfilesEvent, profilesEventNames } from "../events/index.ts";
import {
  PROFILES_STATUSES,
  PROFILES_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface ProfilesListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateProfilesInput {
  playerId: string;
  supportSummary?: string;
}

export interface UpdateProfilesInput {
  playerId?: string;
  supportSummary?: string;
  status?: string;
}


export class ProfilesService {
  private readonly repo: ProfilesRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new ProfilesRepository(db);
  }

  async list(clubId: string, query: ProfilesListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !PROFILES_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown profiles status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toProfiles), total, page, limit);
  }

  async get(clubId: string, profilesId: string) {
    const row = await this.repo.findById(clubId, profilesId);
    if (!row) {
      throw profilesNotFound(profilesId);
    }
    return toProfiles(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateProfilesInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new ProfilesRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        playerId: input.playerId,
        supportSummary: input.supportSummary,
      });

      await outbox.append(
        createProfilesEvent(
          "created",
          toProfiles(row),
          domainEventMeta(clubId, actorId, "profiles", row.id, correlationId),
        ),
      );
      return row;
    });

    return toProfiles(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    profilesId: string,
    fields: UpdateProfilesInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, profilesId);
    if (!existing) {
      throw profilesNotFound(profilesId);
    }

    if (fields.status !== undefined) {
      if (!PROFILES_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown profiles status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          PROFILES_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw profilesInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new ProfilesRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, profilesId, {
        playerId: fields.playerId,
        supportSummary: fields.supportSummary,
        status: fields.status,
      });
      if (!row) {
        throw profilesNotFound(profilesId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "profiles",
        profilesId,
        correlationId,
      );
      const mapped = toProfiles(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createProfilesEvent(
            fields.status as keyof typeof profilesEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createProfilesEvent(
          "updated",
          { profilesId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toProfiles(updated);
  }

}

export async function getProfilesService(): Promise<ProfilesService> {
  return new ProfilesService(await getDatabaseClient());
}
