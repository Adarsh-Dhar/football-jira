import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  MediaTrainingRepository,
  toMediaTraining,
} from "../repositories/media-training.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  mediaTrainingNotFound,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createMediaTrainingEvent, mediaTrainingEventNames } from "../events/index.ts";
import {
  domainEventMeta,
  paginatedResult,
} from "../utils/index.ts";

export interface MediaTrainingListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateMediaTrainingInput {
  playerId?: string;
  sessionOn: string;
  trainer?: string;
}

export interface UpdateMediaTrainingInput {
  playerId?: string;
  sessionOn?: string;
  trainer?: string;
}


export class MediaTrainingService {
  private readonly repo: MediaTrainingRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new MediaTrainingRepository(db);
  }

  async list(clubId: string, query: MediaTrainingListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;


    const { rows, total } = await this.repo.list(clubId, {
      page,
      limit,
    });

    return paginatedResult(rows.map(toMediaTraining), total, page, limit);
  }

  async get(clubId: string, media_trainingId: string) {
    const row = await this.repo.findById(clubId, media_trainingId);
    if (!row) {
      throw mediaTrainingNotFound(media_trainingId);
    }
    return toMediaTraining(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateMediaTrainingInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new MediaTrainingRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        playerId: input.playerId,
        sessionOn: input.sessionOn,
        trainer: input.trainer,
      });

      await outbox.append(
        createMediaTrainingEvent(
          "created",
          toMediaTraining(row),
          domainEventMeta(clubId, actorId, "media_training", row.id, correlationId),
        ),
      );
      return row;
    });

    return toMediaTraining(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    media_trainingId: string,
    fields: UpdateMediaTrainingInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, media_trainingId);
    if (!existing) {
      throw mediaTrainingNotFound(media_trainingId);
    }



    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new MediaTrainingRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, media_trainingId, {
        playerId: fields.playerId,
        sessionOn: fields.sessionOn,
        trainer: fields.trainer,
      });
      if (!row) {
        throw mediaTrainingNotFound(media_trainingId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "media_training",
        media_trainingId,
        correlationId,
      );
      const mapped = toMediaTraining(row);



      await outbox.append(
        createMediaTrainingEvent(
          "updated",
          { media_trainingId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toMediaTraining(updated);
  }

}

export async function getMediaTrainingService(): Promise<MediaTrainingService> {
  return new MediaTrainingService(await getDatabaseClient());
}
