import { getDatabaseClient } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  TrainingLoadRepository,
  toTrainingLoad,
} from "../repositories/training-load.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import { trainingLoadNotFound } from "../errors/index.ts";
import { createTrainingLoadEvent } from "../events/index.ts";
import {
  domainEventMeta,
  paginatedResult,
} from "../utils/index.ts";

export interface TrainingLoadListQuery {
  playerId?: string;
  from?: string;
  to?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateTrainingLoadInput {
  playerId: string;
  loadDate: string;
  loadValue?: number;
  loadUnit?: string;
  sourceRef?: string;
}

export interface UpdateTrainingLoadInput {
  playerId?: string;
  loadDate?: string;
  loadValue?: number;
  loadUnit?: string;
  sourceRef?: string;
}

export class TrainingLoadService {
  private readonly loads: TrainingLoadRepository;

  constructor(private readonly db: SqlClient) {
    this.loads = new TrainingLoadRepository(db);
  }

  async list(clubId: string, query: TrainingLoadListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    const { rows, total } = await this.loads.list(clubId, {
      playerId: query.playerId,
      from: query.from,
      to: query.to,
      page,
      limit,
    });

    return paginatedResult(rows.map(toTrainingLoad), total, page, limit);
  }

  async get(clubId: string, trainingLoadId: string) {
    const row = await this.loads.findById(clubId, trainingLoadId);
    if (!row) {
      throw trainingLoadNotFound(trainingLoadId);
    }
    return toTrainingLoad(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateTrainingLoadInput,
    correlationId?: string,
  ) {
    const load = await this.loads.create({
      clubId,
      playerId: input.playerId,
      loadDate: input.loadDate,
      loadValue: input.loadValue,
      loadUnit: input.loadUnit,
      sourceRef: input.sourceRef,
    });

    await new EventOutboxWriter(this.db).append(
      createTrainingLoadEvent(
        "created",
        toTrainingLoad(load),
        domainEventMeta(clubId, actorId, "training_load", load.id, correlationId),
      ),
    );

    return toTrainingLoad(load);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    trainingLoadId: string,
    fields: UpdateTrainingLoadInput,
  ) {
    const existing = await this.loads.findById(clubId, trainingLoadId);
    if (!existing) {
      throw trainingLoadNotFound(trainingLoadId);
    }

    const updated = await this.loads.update(clubId, trainingLoadId, {
      playerId: fields.playerId,
      loadDate: fields.loadDate,
      loadValue: fields.loadValue,
      loadUnit: fields.loadUnit,
      sourceRef: fields.sourceRef,
    });
    if (!updated) {
      throw trainingLoadNotFound(trainingLoadId);
    }

    await new EventOutboxWriter(this.db).append(
      createTrainingLoadEvent(
        "updated",
        { trainingLoadId, changes: Object.keys(fields) },
        domainEventMeta(clubId, actorId, "training_load", trainingLoadId),
      ),
    );

    return toTrainingLoad(updated);
  }
}

export async function getTrainingLoadService(): Promise<TrainingLoadService> {
  return new TrainingLoadService(await getDatabaseClient());
}
