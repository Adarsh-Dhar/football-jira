import { getDatabaseClient } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  FitnessResultRepository,
  toFitnessResult,
} from "../repositories/fitness-result.repository.ts";
import { FitnessTestRepository } from "../repositories/fitness-test.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  fitnessResultNotFound,
  fitnessResultTestNotFound,
} from "../errors/index.ts";
import { createFitnessResultEvent } from "../events/index.ts";
import {
  domainEventMeta,
  paginatedResult,
} from "../utils/index.ts";

export interface FitnessResultListQuery {
  testId?: string;
  playerId?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateFitnessResultInput {
  testId: string;
  playerId: string;
  resultValue?: number;
}

export interface UpdateFitnessResultInput {
  testId?: string;
  playerId?: string;
  resultValue?: number;
}

export class FitnessResultService {
  private readonly results: FitnessResultRepository;
  private readonly tests: FitnessTestRepository;

  constructor(private readonly db: SqlClient) {
    this.results = new FitnessResultRepository(db);
    this.tests = new FitnessTestRepository(db);
  }

  async list(clubId: string, query: FitnessResultListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    const { rows, total } = await this.results.list(clubId, {
      testId: query.testId,
      playerId: query.playerId,
      page,
      limit,
    });

    return paginatedResult(rows.map(toFitnessResult), total, page, limit);
  }

  async get(clubId: string, resultId: string) {
    const row = await this.results.findById(clubId, resultId);
    if (!row) {
      throw fitnessResultNotFound(resultId);
    }
    return toFitnessResult(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateFitnessResultInput,
    correlationId?: string,
  ) {
    const test = await this.tests.findById(clubId, input.testId);
    if (!test) {
      throw fitnessResultTestNotFound(input.testId);
    }

    const result = await this.results.create({
      clubId,
      testId: input.testId,
      playerId: input.playerId,
      resultValue: input.resultValue,
    });

    await new EventOutboxWriter(this.db).append(
      createFitnessResultEvent(
        "created",
        toFitnessResult(result),
        domainEventMeta(clubId, actorId, "fitness_result", result.id, correlationId),
      ),
    );

    return toFitnessResult(result);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    resultId: string,
    fields: UpdateFitnessResultInput,
  ) {
    const existing = await this.results.findById(clubId, resultId);
    if (!existing) {
      throw fitnessResultNotFound(resultId);
    }

    const nextTestId = fields.testId ?? existing.test_id;
    if (nextTestId !== existing.test_id || fields.testId !== undefined) {
      const test = await this.tests.findById(clubId, nextTestId);
      if (!test) {
        throw fitnessResultTestNotFound(nextTestId);
      }
    }

    const updated = await this.results.update(clubId, resultId, {
      testId: fields.testId,
      playerId: fields.playerId,
      resultValue: fields.resultValue,
    });
    if (!updated) {
      throw fitnessResultNotFound(resultId);
    }

    await new EventOutboxWriter(this.db).append(
      createFitnessResultEvent(
        "updated",
        { resultId, changes: Object.keys(fields) },
        domainEventMeta(clubId, actorId, "fitness_result", resultId),
      ),
    );

    return toFitnessResult(updated);
  }
}

export async function getFitnessResultService(): Promise<FitnessResultService> {
  return new FitnessResultService(await getDatabaseClient());
}
