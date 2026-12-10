import { getDatabaseClient } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  FitnessTestRepository,
  toFitnessTest,
} from "../repositories/fitness-test.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  fitnessTestNotFound,
  fitnessTestInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createFitnessTestEvent } from "../events/index.ts";
import {
  FITNESS_TEST_STATUSES,
  FITNESS_TEST_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface FitnessTestListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateFitnessTestInput {
  testName: string;
  scheduledOn?: string;
}

export interface UpdateFitnessTestInput {
  testName?: string;
  scheduledOn?: string;
  status?: string;
}

export class FitnessTestService {
  private readonly tests: FitnessTestRepository;

  constructor(private readonly db: SqlClient) {
    this.tests = new FitnessTestRepository(db);
  }

  async list(clubId: string, query: FitnessTestListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !FITNESS_TEST_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown fitness test status: ${query.status}`);
    }

    const { rows, total } = await this.tests.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toFitnessTest), total, page, limit);
  }

  async get(clubId: string, testId: string) {
    const row = await this.tests.findById(clubId, testId);
    if (!row) {
      throw fitnessTestNotFound(testId);
    }
    return toFitnessTest(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateFitnessTestInput,
    correlationId?: string,
  ) {
    const test = await this.tests.create({
      clubId,
      testName: input.testName,
      scheduledOn: input.scheduledOn,
    });

    await new EventOutboxWriter(this.db).append(
      createFitnessTestEvent(
        "created",
        toFitnessTest(test),
        domainEventMeta(clubId, actorId, "fitness_test", test.id, correlationId),
      ),
    );

    return toFitnessTest(test);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    testId: string,
    fields: UpdateFitnessTestInput,
  ) {
    const existing = await this.tests.findById(clubId, testId);
    if (!existing) {
      throw fitnessTestNotFound(testId);
    }

    if (existing.status !== "planned") {
      throw fitnessTestInvalidTransition({
        reason: "Only planned fitness tests can be modified",
      });
    }

    if (fields.status !== undefined) {
      if (!FITNESS_TEST_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown fitness test status: ${fields.status}`);
      }
      if (fields.status !== existing.status) {
        if (!isValidTransition(FITNESS_TEST_STATUS_TRANSITIONS, existing.status, fields.status)) {
          throw fitnessTestInvalidTransition({
            from: existing.status,
            to: fields.status,
          });
        }
      }
    }

    const updated = await this.tests.update(clubId, testId, {
      testName: fields.testName,
      scheduledOn: fields.scheduledOn,
      status: fields.status,
    });
    if (!updated) {
      throw fitnessTestNotFound(testId);
    }

    const fromStatus: string = existing.status;
    const meta = domainEventMeta(clubId, actorId, "fitness_test", testId);
    const outbox = new EventOutboxWriter(this.db);

    if (fields.status === "completed" && fromStatus !== "completed") {
      await outbox.append(
        createFitnessTestEvent("completed", toFitnessTest(updated), meta),
      );
    } else if (fields.status === "cancelled" && fromStatus !== "cancelled") {
      await outbox.append(
        createFitnessTestEvent("cancelled", toFitnessTest(updated), meta),
      );
    } else {
      await outbox.append(
        createFitnessTestEvent(
          "updated",
          { testId, changes: Object.keys(fields) },
          meta,
        ),
      );
    }

    return toFitnessTest(updated);
  }
}

export async function getFitnessTestService(): Promise<FitnessTestService> {
  return new FitnessTestService(await getDatabaseClient());
}
