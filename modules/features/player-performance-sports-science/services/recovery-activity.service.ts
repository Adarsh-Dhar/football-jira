import { getDatabaseClient } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  RecoveryActivityRepository,
  toRecoveryActivity,
} from "../repositories/recovery-activity.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  recoveryActivityNotFound,
  recoveryActivityInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createRecoveryActivityEvent } from "../events/index.ts";
import {
  RECOVERY_ACTIVITY_STATUSES,
  RECOVERY_ACTIVITY_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface RecoveryActivityListQuery {
  status?: string;
  playerId?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateRecoveryActivityInput {
  playerId: string;
  activity: string;
  scheduledAt?: string;
}

export interface UpdateRecoveryActivityInput {
  playerId?: string;
  activity?: string;
  scheduledAt?: string;
  status?: string;
}

export class RecoveryActivityService {
  private readonly activities: RecoveryActivityRepository;

  constructor(private readonly db: SqlClient) {
    this.activities = new RecoveryActivityRepository(db);
  }

  async list(clubId: string, query: RecoveryActivityListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !RECOVERY_ACTIVITY_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown recovery activity status: ${query.status}`);
    }

    const { rows, total } = await this.activities.list(clubId, {
      status: query.status,
      playerId: query.playerId,
      page,
      limit,
    });

    return paginatedResult(rows.map(toRecoveryActivity), total, page, limit);
  }

  async get(clubId: string, activityId: string) {
    const row = await this.activities.findById(clubId, activityId);
    if (!row) {
      throw recoveryActivityNotFound(activityId);
    }
    return toRecoveryActivity(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateRecoveryActivityInput,
    correlationId?: string,
  ) {
    const activity = await this.activities.create({
      clubId,
      playerId: input.playerId,
      activity: input.activity,
      scheduledAt: input.scheduledAt,
    });

    await new EventOutboxWriter(this.db).append(
      createRecoveryActivityEvent(
        "created",
        toRecoveryActivity(activity),
        domainEventMeta(clubId, actorId, "recovery_activity", activity.id, correlationId),
      ),
    );

    return toRecoveryActivity(activity);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    activityId: string,
    fields: UpdateRecoveryActivityInput,
  ) {
    const existing = await this.activities.findById(clubId, activityId);
    if (!existing) {
      throw recoveryActivityNotFound(activityId);
    }

    if (existing.status !== "scheduled") {
      throw recoveryActivityInvalidTransition({
        reason: "Only scheduled recovery activities can be modified",
      });
    }

    if (fields.status !== undefined) {
      if (!RECOVERY_ACTIVITY_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown recovery activity status: ${fields.status}`);
      }
      if (fields.status !== existing.status) {
        if (!isValidTransition(RECOVERY_ACTIVITY_STATUS_TRANSITIONS, existing.status, fields.status)) {
          throw recoveryActivityInvalidTransition({
            from: existing.status,
            to: fields.status,
          });
        }
      }
    }

    const updated = await this.activities.update(clubId, activityId, {
      playerId: fields.playerId,
      activity: fields.activity,
      scheduledAt: fields.scheduledAt,
      status: fields.status,
    });
    if (!updated) {
      throw recoveryActivityNotFound(activityId);
    }

    const fromStatus: string = existing.status;
    const meta = domainEventMeta(clubId, actorId, "recovery_activity", activityId);
    const outbox = new EventOutboxWriter(this.db);

    if (fields.status === "done" && fromStatus !== "done") {
      await outbox.append(
        createRecoveryActivityEvent("done", toRecoveryActivity(updated), meta),
      );
    } else if (fields.status === "skipped" && fromStatus !== "skipped") {
      await outbox.append(
        createRecoveryActivityEvent("skipped", toRecoveryActivity(updated), meta),
      );
    } else {
      await outbox.append(
        createRecoveryActivityEvent(
          "updated",
          { activityId, changes: Object.keys(fields) },
          meta,
        ),
      );
    }

    return toRecoveryActivity(updated);
  }
}

export async function getRecoveryActivityService(): Promise<RecoveryActivityService> {
  return new RecoveryActivityService(await getDatabaseClient());
}
