import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  ImageRightsConsentsRepository,
  toImageRightsConsents,
} from "../repositories/image-rights-consents.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  imageRightsConsentsNotFound,
  imageRightsConsentsInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createImageRightsConsentsEvent, imageRightsConsentsEventNames } from "../events/index.ts";
import {
  IMAGE_RIGHTS_CONSENTS_STATUSES,
  IMAGE_RIGHTS_CONSENTS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface ImageRightsConsentsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateImageRightsConsentsInput {
  playerId: string;
  scope: string;
  expiresOn?: string;
}

export interface UpdateImageRightsConsentsInput {
  playerId?: string;
  scope?: string;
  expiresOn?: string;
  status?: string;
}


export class ImageRightsConsentsService {
  private readonly repo: ImageRightsConsentsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new ImageRightsConsentsRepository(db);
  }

  async list(clubId: string, query: ImageRightsConsentsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !IMAGE_RIGHTS_CONSENTS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown image-rights-consents status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toImageRightsConsents), total, page, limit);
  }

  async get(clubId: string, image_rights_consentsId: string) {
    const row = await this.repo.findById(clubId, image_rights_consentsId);
    if (!row) {
      throw imageRightsConsentsNotFound(image_rights_consentsId);
    }
    return toImageRightsConsents(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateImageRightsConsentsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new ImageRightsConsentsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        playerId: input.playerId,
        scope: input.scope,
        expiresOn: input.expiresOn,
      });

      await outbox.append(
        createImageRightsConsentsEvent(
          "created",
          toImageRightsConsents(row),
          domainEventMeta(clubId, actorId, "image_rights_consents", row.id, correlationId),
        ),
      );
      return row;
    });

    return toImageRightsConsents(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    image_rights_consentsId: string,
    fields: UpdateImageRightsConsentsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, image_rights_consentsId);
    if (!existing) {
      throw imageRightsConsentsNotFound(image_rights_consentsId);
    }

    if (fields.status !== undefined) {
      if (!IMAGE_RIGHTS_CONSENTS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown image-rights-consents status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          IMAGE_RIGHTS_CONSENTS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw imageRightsConsentsInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new ImageRightsConsentsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, image_rights_consentsId, {
        playerId: fields.playerId,
        scope: fields.scope,
        expiresOn: fields.expiresOn,
        status: fields.status,
      });
      if (!row) {
        throw imageRightsConsentsNotFound(image_rights_consentsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "image_rights_consents",
        image_rights_consentsId,
        correlationId,
      );
      const mapped = toImageRightsConsents(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createImageRightsConsentsEvent(
            fields.status as keyof typeof imageRightsConsentsEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createImageRightsConsentsEvent(
          "updated",
          { image_rights_consentsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toImageRightsConsents(updated);
  }

}

export async function getImageRightsConsentsService(): Promise<ImageRightsConsentsService> {
  return new ImageRightsConsentsService(await getDatabaseClient());
}
