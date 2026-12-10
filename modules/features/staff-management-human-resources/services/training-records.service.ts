import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  TrainingRecordsRepository,
  toTrainingRecords,
} from "../repositories/training-records.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  trainingRecordsNotFound,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createTrainingRecordsEvent, trainingRecordsEventNames } from "../events/index.ts";
import {
  domainEventMeta,
  paginatedResult,
} from "../utils/index.ts";

export interface TrainingRecordsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateTrainingRecordsInput {
  staffId: string;
  course: string;
  completedOn?: string;
}

export interface UpdateTrainingRecordsInput {
  staffId?: string;
  course?: string;
  completedOn?: string;
}


export class TrainingRecordsService {
  private readonly repo: TrainingRecordsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new TrainingRecordsRepository(db);
  }

  async list(clubId: string, query: TrainingRecordsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;


    const { rows, total } = await this.repo.list(clubId, {
      page,
      limit,
    });

    return paginatedResult(rows.map(toTrainingRecords), total, page, limit);
  }

  async get(clubId: string, training_recordsId: string) {
    const row = await this.repo.findById(clubId, training_recordsId);
    if (!row) {
      throw trainingRecordsNotFound(training_recordsId);
    }
    return toTrainingRecords(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateTrainingRecordsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new TrainingRecordsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        staffId: input.staffId,
        course: input.course,
        completedOn: input.completedOn,
      });

      await outbox.append(
        createTrainingRecordsEvent(
          "created",
          toTrainingRecords(row),
          domainEventMeta(clubId, actorId, "training_records", row.id, correlationId),
        ),
      );
      return row;
    });

    return toTrainingRecords(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    training_recordsId: string,
    fields: UpdateTrainingRecordsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, training_recordsId);
    if (!existing) {
      throw trainingRecordsNotFound(training_recordsId);
    }



    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new TrainingRecordsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, training_recordsId, {
        staffId: fields.staffId,
        course: fields.course,
        completedOn: fields.completedOn,
      });
      if (!row) {
        throw trainingRecordsNotFound(training_recordsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "training_records",
        training_recordsId,
        correlationId,
      );
      const mapped = toTrainingRecords(row);



      await outbox.append(
        createTrainingRecordsEvent(
          "updated",
          { training_recordsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toTrainingRecords(updated);
  }

}

export async function getTrainingRecordsService(): Promise<TrainingRecordsService> {
  return new TrainingRecordsService(await getDatabaseClient());
}
