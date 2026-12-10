import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  TrainingCoursesRepository,
  toTrainingCourses,
} from "../repositories/training-courses.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  trainingCoursesNotFound,
  trainingCoursesInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createTrainingCoursesEvent, trainingCoursesEventNames } from "../events/index.ts";
import {
  TRAINING_COURSES_STATUSES,
  TRAINING_COURSES_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface TrainingCoursesListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateTrainingCoursesInput {
  title: string;
  audience?: string;
  dueOn?: string;
}

export interface UpdateTrainingCoursesInput {
  title?: string;
  audience?: string;
  dueOn?: string;
  status?: string;
}


export class TrainingCoursesService {
  private readonly repo: TrainingCoursesRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new TrainingCoursesRepository(db);
  }

  async list(clubId: string, query: TrainingCoursesListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !TRAINING_COURSES_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown training-courses status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toTrainingCourses), total, page, limit);
  }

  async get(clubId: string, training_coursesId: string) {
    const row = await this.repo.findById(clubId, training_coursesId);
    if (!row) {
      throw trainingCoursesNotFound(training_coursesId);
    }
    return toTrainingCourses(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateTrainingCoursesInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new TrainingCoursesRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        title: input.title,
        audience: input.audience,
        dueOn: input.dueOn,
      });

      await outbox.append(
        createTrainingCoursesEvent(
          "created",
          toTrainingCourses(row),
          domainEventMeta(clubId, actorId, "training_courses", row.id, correlationId),
        ),
      );
      return row;
    });

    return toTrainingCourses(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    training_coursesId: string,
    fields: UpdateTrainingCoursesInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, training_coursesId);
    if (!existing) {
      throw trainingCoursesNotFound(training_coursesId);
    }

    if (fields.status !== undefined) {
      if (!TRAINING_COURSES_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown training-courses status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          TRAINING_COURSES_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw trainingCoursesInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new TrainingCoursesRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, training_coursesId, {
        title: fields.title,
        audience: fields.audience,
        dueOn: fields.dueOn,
        status: fields.status,
      });
      if (!row) {
        throw trainingCoursesNotFound(training_coursesId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "training_courses",
        training_coursesId,
        correlationId,
      );
      const mapped = toTrainingCourses(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createTrainingCoursesEvent(
            fields.status as keyof typeof trainingCoursesEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createTrainingCoursesEvent(
          "updated",
          { training_coursesId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toTrainingCourses(updated);
  }

}

export async function getTrainingCoursesService(): Promise<TrainingCoursesService> {
  return new TrainingCoursesService(await getDatabaseClient());
}
