import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  SquadAlertRepository,
  toSquadAlert,
} from "../repositories/squad-alert.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  squadAlertNotFound,
  squadAlertInvalidTransition,
  squadAlertDuplicate,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createSquadAlertEvent } from "../events/index.ts";
import {
  SQUAD_ALERT_STATUSES,
  SQUAD_ALERT_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  nowIso,
  paginatedResult,
} from "../utils/index.ts";

export interface SquadAlertListQuery {
  fixtureId?: string;
  playerId?: string;
  alertType?: string;
  status?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateSquadAlertInput {
  fixtureId: string;
  playerId: string;
  alertType: string;
  raisedAt?: string;
}

export interface UpdateSquadAlertInput {
  fixtureId?: string;
  playerId?: string;
  alertType?: string;
  raisedAt?: string;
  status?: string;
}

/**
 * Warns squad selectors when an ineligible player is picked
 * for a fixture. Alerts are deduplicated per
 * fixture+player while open and follow
 * open -> acknowledged -> resolved.
 */
export class SquadAlertService {
  private readonly alerts: SquadAlertRepository;

  constructor(private readonly db: SqlClient) {
    this.alerts = new SquadAlertRepository(db);
  }

  private assertStatus(status: string) {
    if (
      !SQUAD_ALERT_STATUSES.includes(
        status as (typeof SQUAD_ALERT_STATUSES)[number],
      )
    ) {
      throw invalidInput(`Unknown squad alert status: ${status}`);
    }
  }

  async list(clubId: string, query: SquadAlertListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status) {
      this.assertStatus(query.status);
    }

    const { rows, total } = await this.alerts.list(clubId, {
      fixtureId: query.fixtureId,
      playerId: query.playerId,
      alertType: query.alertType,
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toSquadAlert), total, page, limit);
  }

  async get(clubId: string, alertId: string) {
    const row = await this.alerts.findById(clubId, alertId);
    if (!row) {
      throw squadAlertNotFound(alertId);
    }
    return toSquadAlert(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateSquadAlertInput,
    correlationId?: string,
  ) {
    const duplicate = await this.alerts.findOpenByFixtureAndPlayer(
      clubId,
      input.fixtureId,
      input.playerId,
    );
    if (duplicate) {
      throw squadAlertDuplicate({
        fixtureId: input.fixtureId,
        playerId: input.playerId,
        alertId: duplicate.id,
      });
    }

    const alert = await withTransaction(this.db, async (tx) => {
      const repo = new SquadAlertRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        fixtureId: input.fixtureId,
        playerId: input.playerId,
        alertType: input.alertType,
        raisedAt: input.raisedAt ?? nowIso(),
        status: "open",
      });

      await outbox.append(
        createSquadAlertEvent(
          "created",
          toSquadAlert(row),
          domainEventMeta(
            clubId,
            actorId,
            "squad_alert",
            row.id,
            correlationId,
          ),
        ),
      );
      return row;
    });

    return toSquadAlert(alert);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    alertId: string,
    fields: UpdateSquadAlertInput,
    correlationId?: string,
  ) {
    const existing = await this.alerts.findById(clubId, alertId);
    if (!existing) {
      throw squadAlertNotFound(alertId);
    }

    if (fields.status !== undefined) {
      this.assertStatus(fields.status);
      if (fields.status !== existing.status) {
        if (
          !isValidTransition(
            SQUAD_ALERT_STATUS_TRANSITIONS,
            existing.status,
            fields.status,
          )
        ) {
          throw squadAlertInvalidTransition({
            from: existing.status,
            to: fields.status,
          });
        }
      }
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new SquadAlertRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.update(clubId, alertId, {
        fixtureId: fields.fixtureId,
        playerId: fields.playerId,
        alertType: fields.alertType,
        raisedAt: fields.raisedAt,
        status: fields.status,
      });
      if (!row) {
        throw squadAlertNotFound(alertId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "squad_alert",
        alertId,
        correlationId,
      );
      const mapped = toSquadAlert(row);

      if (fields.status && fields.status !== existing.status) {
        const eventKey =
          fields.status === "acknowledged"
            ? "acknowledged"
            : fields.status === "resolved"
              ? "resolved"
              : "updated";
        await outbox.append(
          createSquadAlertEvent(eventKey, mapped, {
            ...meta,
            causationId: meta.correlationId,
          }),
        );
      } else {
        await outbox.append(
          createSquadAlertEvent(
            "updated",
            { alertId, changes: Object.keys(fields) },
            meta,
          ),
        );
      }
      return row;
    });

    return toSquadAlert(updated);
  }
}

export async function getSquadAlertService(): Promise<SquadAlertService> {
  return new SquadAlertService(await getDatabaseClient());
}
