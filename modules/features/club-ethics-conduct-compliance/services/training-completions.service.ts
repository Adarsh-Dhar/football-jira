import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  TrainingCompletionsRepository,
  toTrainingCompletions,
} from "../repositories/training-completions.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  trainingCompletionsNotFound,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createTrainingCompletionsEvent, trainingCompletionsEventNames } from "../events/index.ts";
import {
  domainEventMeta,
  paginatedResult,
} from "../utils/index.ts";

export interface TrainingCompletionsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateTrainingCompletionsInput {
  courseId: string;
  personId: string;
  completedOn?: string;
}

export interface UpdateTrainingCompletionsInput {
  courseId?: string;
  personId?: string;
  completedOn?: string;
}


export class TrainingCompletionsService {
  private readonly repo: TrainingCompletionsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new TrainingCompletionsRepository(db);
  }

  async list(clubId: string, query: TrainingCompletionsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;


    const { rows, total } = await this.repo.list(clubId, {
      page,
      limit,
    });

    return paginatedResult(rows.map(toTrainingCompletions), total, page, limit);
  }

  async get(clubId: string, training_completionsId: string) {
    const row = await this.repo.findById(clubId, training_completionsId);
    if (!row) {
      throw trainingCompletionsNotFound(training_completionsId);
    }
    return toTrainingCompletions(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateTrainingCompletionsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new TrainingCompletionsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        courseId: input.courseId,
        personId: input.personId,
        completedOn: input.completedOn,
      });

      await outbox.append(
        createTrainingCompletionsEvent(
          "created",
          toTrainingCompletions(row),
          domainEventMeta(clubId, actorId, "training_completions", row.id, correlationId),
        ),
      );
      return row;
    });

    return toTrainingCompletions(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    training_completionsId: string,
    fields: UpdateTrainingCompletionsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, training_completionsId);
    if (!existing) {
      throw trainingCompletionsNotFound(training_completionsId);
    }



    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new TrainingCompletionsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, training_completionsId, {
        courseId: fields.courseId,
        personId: fields.personId,
        completedOn: fields.completedOn,
      });
      if (!row) {
        throw trainingCompletionsNotFound(training_completionsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "training_completions",
        training_completionsId,
        correlationId,
      );
      const mapped = toTrainingCompletions(row);



      await outbox.append(
        createTrainingCompletionsEvent(
          "updated",
          { training_completionsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toTrainingCompletions(updated);
  }

}

export async function getTrainingCompletionsService(): Promise<TrainingCompletionsService> {
  return new TrainingCompletionsService(await getDatabaseClient());
}
