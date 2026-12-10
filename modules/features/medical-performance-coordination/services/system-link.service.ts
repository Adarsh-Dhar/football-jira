import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  SystemLinkRepository,
  toSystemLink,
} from "../repositories/system-link.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  systemLinkNotFound,
  systemLinkInvalidTransition,
  systemLinkDuplicate,
  invalidInput,
} from "../errors/index.ts";
import { createSystemLinkEvent } from "../events/index.ts";
import {
  SYSTEM_LINK_STATUSES,
  SYSTEM_LINK_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface SystemLinkListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateSystemLinkInput {
  externalSystem: string;
  externalRef: string;
  playerId?: string;
}

export interface UpdateSystemLinkInput {
  externalSystem?: string;
  externalRef?: string;
  playerId?: string;
  status?: string;
}

/**
 * Links to the external medical platform. Restricted
 * resource: only references cross the boundary, never
 * clinical content.
 */
export class SystemLinkService {
  private readonly links: SystemLinkRepository;

  constructor(private readonly db: SqlClient) {
    this.links = new SystemLinkRepository(db);
  }

  async list(clubId: string, query: SystemLinkListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (
      query.status &&
      !SYSTEM_LINK_STATUSES.includes(query.status as never)
    ) {
      throw invalidInput(`Unknown system link status: ${query.status}`);
    }

    const { rows, total } = await this.links.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toSystemLink), total, page, limit);
  }

  async get(clubId: string, linkId: string) {
    const row = await this.links.findById(clubId, linkId);
    if (!row) {
      throw systemLinkNotFound(linkId);
    }
    return toSystemLink(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateSystemLinkInput,
    correlationId?: string,
  ) {
    const duplicate = await this.links.findActiveByExternalRef(
      clubId,
      input.externalSystem,
      input.externalRef,
    );
    if (duplicate) {
      throw systemLinkDuplicate({
        externalSystem: input.externalSystem,
        externalRef: input.externalRef,
        existingLinkId: duplicate.id,
      });
    }

    const link = await withTransaction(this.db, async (tx) => {
      const repo = new SystemLinkRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        externalSystem: input.externalSystem,
        externalRef: input.externalRef,
        playerId: input.playerId,
      });

      await outbox.append(
        createSystemLinkEvent(
          "created",
          toSystemLink(row),
          domainEventMeta(
            clubId,
            actorId,
            "system_link",
            row.id,
            correlationId,
          ),
        ),
      );
      return row;
    });

    return toSystemLink(link);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    linkId: string,
    fields: UpdateSystemLinkInput,
    correlationId?: string,
  ) {
    const existing = await this.links.findById(clubId, linkId);
    if (!existing) {
      throw systemLinkNotFound(linkId);
    }

    if (existing.status === "revoked") {
      throw systemLinkInvalidTransition({
        reason: `System link ${linkId} is revoked`,
      });
    }

    if (fields.status !== undefined && fields.status !== existing.status) {
      if (!SYSTEM_LINK_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown system link status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          SYSTEM_LINK_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw systemLinkInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }

    const nextSystem = fields.externalSystem ?? existing.external_system;
    const nextRef = fields.externalRef ?? existing.external_ref;
    if (
      nextSystem !== existing.external_system ||
      nextRef !== existing.external_ref
    ) {
      const duplicate = await this.links.findActiveByExternalRef(
        clubId,
        nextSystem,
        nextRef,
      );
      if (duplicate && duplicate.id !== linkId) {
        throw systemLinkDuplicate({
          externalSystem: nextSystem,
          externalRef: nextRef,
          existingLinkId: duplicate.id,
        });
      }
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new SystemLinkRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, linkId, {
        externalSystem: fields.externalSystem,
        externalRef: fields.externalRef,
        playerId: fields.playerId,
        status: fields.status,
      });
      if (!row) {
        throw systemLinkNotFound(linkId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "system_link",
        linkId,
        correlationId,
      );
      const mapped = toSystemLink(row);

      if (fields.status === "revoked" && existing.status !== "revoked") {
        await outbox.append(
          createSystemLinkEvent("revoked", mapped, {
            ...meta,
            causationId: meta.correlationId,
          }),
        );
      } else {
        await outbox.append(
          createSystemLinkEvent(
            "updated",
            { link: mapped, changes: Object.keys(fields) },
            meta,
          ),
        );
      }

      return row;
    });

    return toSystemLink(updated);
  }
}

export async function getSystemLinkService(): Promise<SystemLinkService> {
  return new SystemLinkService(await getDatabaseClient());
}
