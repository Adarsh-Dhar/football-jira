import { getDatabaseClient } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  TrainingProgrammeRepository,
  toTrainingProgramme,
} from "../repositories/training-programme.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  trainingProgrammeNotFound,
  trainingProgrammeInvalidStatus,
  trainingProgrammeInvalidDates,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createTrainingProgrammeEvent } from "../events/index.ts";
import {
  TRAINING_PROGRAMME_STATUSES,
  TRAINING_PROGRAMME_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidDateString,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface TrainingProgrammeListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateTrainingProgrammeInput {
  title: string;
  startOn: string;
  endOn: string;
  matchweekRef?: string;
}

export interface UpdateTrainingProgrammeInput {
  title?: string;
  startOn?: string;
  endOn?: string;
  matchweekRef?: string | null;
  status?: string;
}

export class TrainingProgrammeService {
  private readonly programmes: TrainingProgrammeRepository;

  constructor(private readonly db: SqlClient) {
    this.programmes = new TrainingProgrammeRepository(db);
  }

  async list(clubId: string, query: TrainingProgrammeListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !TRAINING_PROGRAMME_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown training programme status: ${query.status}`);
    }

    const { rows, total } = await this.programmes.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toTrainingProgramme), total, page, limit);
  }

  async get(clubId: string, programmeId: string) {
    const row = await this.programmes.findById(clubId, programmeId);
    if (!row) {
      throw trainingProgrammeNotFound(programmeId);
    }
    return toTrainingProgramme(row);
  }

  private assertValidDates(startOn: string, endOn: string) {
    if (!isValidDateString(startOn) || !isValidDateString(endOn)) {
      throw invalidInput("Programme dates must be ISO dates (YYYY-MM-DD)");
    }
    if (endOn < startOn) {
      throw trainingProgrammeInvalidDates({ startOn, endOn });
    }
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateTrainingProgrammeInput,
    correlationId?: string,
  ) {
    this.assertValidDates(input.startOn, input.endOn);

    const programme = await this.programmes.create({
      clubId,
      title: input.title,
      startOn: input.startOn,
      endOn: input.endOn,
      matchweekRef: input.matchweekRef,
    });

    await new EventOutboxWriter(this.db).append(
      createTrainingProgrammeEvent(
        "created",
        toTrainingProgramme(programme),
        domainEventMeta(clubId, actorId, "training_programme", programme.id, correlationId),
      ),
    );

    return toTrainingProgramme(programme);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    programmeId: string,
    fields: UpdateTrainingProgrammeInput,
  ) {
    const existing = await this.programmes.findById(clubId, programmeId);
    if (!existing) {
      throw trainingProgrammeNotFound(programmeId);
    }

    const startOn = fields.startOn ?? String(existing.start_on).slice(0, 10);
    const endOn = fields.endOn ?? String(existing.end_on).slice(0, 10);
    if (fields.startOn !== undefined || fields.endOn !== undefined) {
      this.assertValidDates(startOn, endOn);
    }

    if (fields.status !== undefined) {
      if (!TRAINING_PROGRAMME_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown training programme status: ${fields.status}`);
      }
      if (fields.status !== existing.status) {
        if (!isValidTransition(TRAINING_PROGRAMME_STATUS_TRANSITIONS, existing.status, fields.status)) {
          throw trainingProgrammeInvalidStatus({
            from: existing.status,
            to: fields.status,
          });
        }
      }
    }

    const updated = await this.programmes.update(clubId, programmeId, {
      title: fields.title,
      startOn: fields.startOn,
      endOn: fields.endOn,
      matchweekRef: fields.matchweekRef,
      status: fields.status,
    });
    if (!updated) {
      throw trainingProgrammeNotFound(programmeId);
    }

    const meta = domainEventMeta(clubId, actorId, "training_programme", programmeId);
    const outbox = new EventOutboxWriter(this.db);

    if (fields.status === "active" && existing.status !== "active") {
      await outbox.append(
        createTrainingProgrammeEvent("activated", toTrainingProgramme(updated), meta),
      );
    } else if (fields.status === "completed" && existing.status !== "completed") {
      await outbox.append(
        createTrainingProgrammeEvent("completed", toTrainingProgramme(updated), meta),
      );
    } else {
      await outbox.append(
        createTrainingProgrammeEvent(
          "updated",
          { programmeId, changes: Object.keys(fields) },
          meta,
        ),
      );
    }

    return toTrainingProgramme(updated);
  }
}

export async function getTrainingProgrammeService(): Promise<TrainingProgrammeService> {
  return new TrainingProgrammeService(await getDatabaseClient());
}
