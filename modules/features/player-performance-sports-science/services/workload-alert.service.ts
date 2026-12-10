import { getDatabaseClient } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  WorkloadAlertRepository,
  toWorkloadAlert,
} from "../repositories/workload-alert.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  workloadAlertNotFound,
  workloadAlertInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createWorkloadAlertEvent } from "../events/index.ts";
import {
  WORKLOAD_ALERT_STATUSES,
  WORKLOAD_ALERT_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface WorkloadAlertListQuery {
  status?: string;
  playerId?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateWorkloadAlertInput {
  playerId: string;
  alertType: string;
  raisedAt?: string;
}

export interface UpdateWorkloadAlertInput {
  playerId?: string;
  alertType?: string;
  raisedAt?: string;
  status?: string;
}

export class WorkloadAlertService {
  private readonly alerts: WorkloadAlertRepository;

  constructor(private readonly db: SqlClient) {
    this.alerts = new WorkloadAlertRepository(db);
  }

  async list(clubId: string, query: WorkloadAlertListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !WORKLOAD_ALERT_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown workload alert status: ${query.status}`);
    }

    const { rows, total } = await this.alerts.list(clubId, {
      status: query.status,
      playerId: query.playerId,
      page,
      limit,
    });

    return paginatedResult(rows.map(toWorkloadAlert), total, page, limit);
  }

  async get(clubId: string, alertId: string) {
    const row = await this.alerts.findById(clubId, alertId);
    if (!row) {
      throw workloadAlertNotFound(alertId);
    }
    return toWorkloadAlert(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateWorkloadAlertInput,
    correlationId?: string,
  ) {
    const alert = await this.alerts.create({
      clubId,
      playerId: input.playerId,
      alertType: input.alertType,
      raisedAt: input.raisedAt,
    });

    await new EventOutboxWriter(this.db).append(
      createWorkloadAlertEvent(
        "created",
        toWorkloadAlert(alert),
        domainEventMeta(clubId, actorId, "workload_alert", alert.id, correlationId),
      ),
    );

    return toWorkloadAlert(alert);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    alertId: string,
    fields: UpdateWorkloadAlertInput,
  ) {
    const existing = await this.alerts.findById(clubId, alertId);
    if (!existing) {
      throw workloadAlertNotFound(alertId);
    }

    if (existing.status === "resolved") {
      throw workloadAlertInvalidTransition({
        reason: "Resolved workload alerts cannot be modified",
      });
    }

    if (fields.status !== undefined) {
      if (!WORKLOAD_ALERT_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown workload alert status: ${fields.status}`);
      }
      if (fields.status !== existing.status) {
        if (!isValidTransition(WORKLOAD_ALERT_STATUS_TRANSITIONS, existing.status, fields.status)) {
          throw workloadAlertInvalidTransition({
            from: existing.status,
            to: fields.status,
          });
        }
      }
    }

    const updated = await this.alerts.update(clubId, alertId, {
      playerId: fields.playerId,
      alertType: fields.alertType,
      raisedAt: fields.raisedAt,
      status: fields.status,
    });
    if (!updated) {
      throw workloadAlertNotFound(alertId);
    }

    const meta = domainEventMeta(clubId, actorId, "workload_alert", alertId);
    const outbox = new EventOutboxWriter(this.db);

    if (fields.status === "acknowledged" && existing.status !== "acknowledged") {
      await outbox.append(
        createWorkloadAlertEvent("acknowledged", toWorkloadAlert(updated), meta),
      );
    } else if (fields.status === "resolved" && existing.status !== "resolved") {
      await outbox.append(
        createWorkloadAlertEvent("resolved", toWorkloadAlert(updated), meta),
      );
    } else {
      await outbox.append(
        createWorkloadAlertEvent(
          "updated",
          { alertId, changes: Object.keys(fields) },
          meta,
        ),
      );
    }

    return toWorkloadAlert(updated);
  }
}

export async function getWorkloadAlertService(): Promise<WorkloadAlertService> {
  return new WorkloadAlertService(await getDatabaseClient());
}
