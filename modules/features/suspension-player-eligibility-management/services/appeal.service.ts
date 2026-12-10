import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  AppealRepository,
  toAppeal,
} from "../repositories/appeal.repository.ts";
import {
  SuspensionRepository,
} from "../repositories/suspension.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  appealNotFound,
  appealInvalidTransition,
  appealDeadlinePassed,
  appealDuplicate,
  suspensionNotFound,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createAppealEvent } from "../events/index.ts";
import { createSuspensionEvent } from "../events/index.ts";
import {
  APPEAL_STATUSES,
  APPEAL_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
  todayIso,
} from "../utils/index.ts";

export interface AppealListQuery {
  suspensionId?: string;
  status?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateAppealInput {
  suspensionId: string;
  deadlineOn?: string;
  filedOn?: string;
}

export interface UpdateAppealInput {
  suspensionId?: string;
  deadlineOn?: string;
  filedOn?: string;
  status?: string;
}

/** Suspensions that can still be appealed. */
const APPEALABLE_SUSPENSION_STATUSES = ["pending", "active", "served"];

export class AppealService {
  private readonly appeals: AppealRepository;
  private readonly suspensions: SuspensionRepository;

  constructor(private readonly db: SqlClient) {
    this.appeals = new AppealRepository(db);
    this.suspensions = new SuspensionRepository(db);
  }

  private assertStatus(status: string) {
    if (
      !APPEAL_STATUSES.includes(
        status as (typeof APPEAL_STATUSES)[number],
      )
    ) {
      throw invalidInput(`Unknown appeal status: ${status}`);
    }
  }

  async list(clubId: string, query: AppealListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status) {
      this.assertStatus(query.status);
    }

    const { rows, total } = await this.appeals.list(clubId, {
      suspensionId: query.suspensionId,
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toAppeal), total, page, limit);
  }

  async get(clubId: string, appealId: string) {
    const row = await this.appeals.findById(clubId, appealId);
    if (!row) {
      throw appealNotFound(appealId);
    }
    return toAppeal(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateAppealInput,
    correlationId?: string,
  ) {
    const suspension = await this.suspensions.findById(
      clubId,
      input.suspensionId,
    );
    if (!suspension) {
      throw suspensionNotFound(input.suspensionId);
    }
    if (
      !APPEALABLE_SUSPENSION_STATUSES.includes(suspension.status)
    ) {
      throw appealInvalidTransition({
        reason: `Suspension is ${suspension.status}`,
      });
    }

    const existing = await this.appeals.findOpenBySuspension(
      clubId,
      input.suspensionId,
    );
    if (existing) {
      throw appealDuplicate({
        suspensionId: input.suspensionId,
        appealId: existing.id,
      });
    }

    // An appeal cannot be filed after its own deadline.
    if (
      input.deadlineOn &&
      !input.filedOn &&
      input.deadlineOn < todayIso()
    ) {
      throw appealDeadlinePassed({
        suspensionId: input.suspensionId,
        deadlineOn: input.deadlineOn,
      });
    }

    const appeal = await withTransaction(this.db, async (tx) => {
      const repo = new AppealRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        suspensionId: input.suspensionId,
        deadlineOn: input.deadlineOn,
        filedOn: input.filedOn,
        status: "open",
      });

      await outbox.append(
        createAppealEvent(
          "created",
          toAppeal(row),
          domainEventMeta(
            clubId,
            actorId,
            "appeal",
            row.id,
            correlationId,
          ),
        ),
      );
      return row;
    });

    return toAppeal(appeal);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    appealId: string,
    fields: UpdateAppealInput,
    correlationId?: string,
  ) {
    const existing = await this.appeals.findById(clubId, appealId);
    if (!existing) {
      throw appealNotFound(appealId);
    }

    if (fields.suspensionId) {
      const suspension = await this.suspensions.findById(
        clubId,
        fields.suspensionId,
      );
      if (!suspension) {
        throw suspensionNotFound(fields.suspensionId);
      }
    }

    if (fields.status !== undefined) {
      this.assertStatus(fields.status);
      if (fields.status !== existing.status) {
        if (
          !isValidTransition(
            APPEAL_STATUS_TRANSITIONS,
            existing.status,
            fields.status,
          )
        ) {
          throw appealInvalidTransition({
            from: existing.status,
            to: fields.status,
          });
        }
        // Decisions cannot be taken after the appeal deadline.
        const deadline =
          fields.deadlineOn ?? existing.deadline_on;
        if (
          (fields.status === "upheld" ||
            fields.status === "rejected") &&
          typeof deadline === "string" &&
          deadline < todayIso()
        ) {
          throw appealDeadlinePassed({
            appealId,
            deadlineOn: deadline,
          });
        }
      }
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new AppealRepository(tx);
      const suspensionsRepo = new SuspensionRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.update(clubId, appealId, {
        suspensionId: fields.suspensionId,
        deadlineOn: fields.deadlineOn ?? undefined,
        filedOn: fields.filedOn ?? undefined,
        status: fields.status,
      });
      if (!row) {
        throw appealNotFound(appealId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "appeal",
        appealId,
        correlationId,
      );
      const mapped = toAppeal(row);

      if (fields.status && fields.status !== existing.status) {
        const eventKey =
          fields.status === "upheld"
            ? "upheld"
            : fields.status === "rejected"
              ? "rejected"
              : "updated";
        await outbox.append(
          createAppealEvent(eventKey, mapped, {
            ...meta,
            causationId: meta.correlationId,
          }),
        );

        // A successful appeal overturns the underlying
        // suspension so eligibility checks stop blocking.
        if (fields.status === "upheld") {
          const suspension = await suspensionsRepo.findById(
            clubId,
            row.suspension_id,
          );
          if (
            suspension &&
            suspension.status !== "overturned" &&
            suspension.status !== "served"
          ) {
            const overturned = await suspensionsRepo.update(
              clubId,
              row.suspension_id,
              { status: "overturned" },
            );
            if (overturned) {
              await outbox.append(
                createSuspensionEvent(
                  "overturned",
                  {
                    suspensionId: row.suspension_id,
                    appealId,
                  },
                  {
                    ...domainEventMeta(
                      clubId,
                      actorId,
                      "suspension",
                      row.suspension_id,
                      correlationId,
                    ),
                    causationId: meta.correlationId,
                  },
                ),
              );
            }
          }
        }
      } else {
        await outbox.append(
          createAppealEvent(
            "updated",
            { appealId, changes: Object.keys(fields) },
            meta,
          ),
        );
      }

      return row;
    });

    return toAppeal(updated);
  }
}

export async function getAppealService(): Promise<AppealService> {
  return new AppealService(await getDatabaseClient());
}
