import { randomUUID } from "node:crypto";

import {
  getDatabaseClient,
  withTransaction,
} from "../database/index.ts";
import type { SqlClient } from "../database/index.ts";
import {
  invalidKpiTransition,
  invalidKpiValue,
  kpiNotFound,
} from "../errors/index.ts";
import { createKpiEvent } from "../events/index.ts";
import { KpiRepository, toKpi } from "../repositories/kpis.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import type { PageQuery, PageResult } from "../types/index.ts";
import { pageMeta } from "../types/index.ts";

export const KPI_STATUSES = ["active", "archived"] as const;

export type KpiStatus = (typeof KPI_STATUSES)[number];

const TRANSITIONS: Record<KpiStatus, KpiStatus[]> = {
  active: ["archived"],
  archived: [],
};

function domainEventMeta(
  clubId: string,
  actorId: string | undefined,
  kpiId: string,
  correlationId?: string,
) {
  return {
    clubId,
    aggregateType: "kpi",
    aggregateId: kpiId,
    correlationId: correlationId ?? randomUUID(),
    actorId,
  };
}

function assertNonNegative(
  value: number | null | undefined,
  field: string,
) {
  if (value !== null && value !== undefined) {
    if (!Number.isFinite(value) || value < 0) {
      throw invalidKpiValue(
        `${field} must be a non-negative number`,
      );
    }
  }
}

export interface KpiListQuery extends PageQuery {
  status?: string;
  metricKey?: string;
}

export interface CreateKpiInput {
  name: string;
  metricKey: string;
  targetValue?: number;
  currentValue?: number;
  period?: string;
}

export interface UpdateKpiInput extends Partial<CreateKpiInput> {
  status?: string;
}

export class KpiService {
  private readonly kpis: KpiRepository;

  constructor(private readonly db: SqlClient) {
    this.kpis = new KpiRepository(db);
  }

  private assertStatus(status: string) {
    if (!KPI_STATUSES.includes(status as KpiStatus)) {
      throw invalidKpiTransition("unknown", status);
    }
  }

  async list(
    clubId: string,
    query: KpiListQuery,
  ): Promise<PageResult<ReturnType<typeof toKpi>>> {
    if (query.status) {
      this.assertStatus(query.status);
    }
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 25;
    const { rows, total } = await this.kpis.list(clubId, {
      status: query.status,
      metricKey: query.metricKey,
      page,
      pageSize,
    });

    return {
      data: rows.map(toKpi),
      meta: pageMeta(total, page, pageSize),
    };
  }

  async get(clubId: string, kpiId: string) {
    const row = await this.kpis.findById(clubId, kpiId);
    if (!row) {
      throw kpiNotFound(kpiId);
    }
    return toKpi(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateKpiInput,
    correlationId?: string,
  ) {
    assertNonNegative(input.targetValue, "targetValue");
    assertNonNegative(input.currentValue, "currentValue");

    const kpi = await withTransaction(this.db, async (tx) => {
      const repo = new KpiRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        name: input.name,
        metricKey: input.metricKey,
        targetValue: input.targetValue,
        currentValue: input.currentValue,
        period: input.period,
      });

      await outbox.append(
        createKpiEvent(
          "created",
          toKpi(row),
          domainEventMeta(clubId, actorId, row.id, correlationId),
        ),
      );
      return row;
    });

    return toKpi(kpi);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    kpiId: string,
    input: UpdateKpiInput,
    correlationId?: string,
  ) {
    const existing = await this.kpis.findById(clubId, kpiId);
    if (!existing) {
      throw kpiNotFound(kpiId);
    }

    const from = existing.status as KpiStatus;
    let eventKey: "updated" | "archived" = "updated";
    let targetReached = false;

    if (input.status !== undefined) {
      this.assertStatus(input.status);
      const to = input.status as KpiStatus;
      if (to !== from) {
        if (!TRANSITIONS[from].includes(to)) {
          throw invalidKpiTransition(from, to);
        }
        eventKey = to === "archived" ? "archived" : "updated";
      }
    } else if (from === "archived") {
      throw invalidKpiTransition(from);
    }

    assertNonNegative(input.targetValue, "targetValue");
    assertNonNegative(input.currentValue, "currentValue");

    // Detect crossing the target threshold with this update.
    const nextTarget =
      input.targetValue !== undefined
        ? input.targetValue
        : existing.target_value === null
          ? null
          : Number(existing.target_value);
    const nextCurrent =
      input.currentValue !== undefined
        ? input.currentValue
        : existing.current_value === null
          ? null
          : Number(existing.current_value);
    const prevTarget =
      existing.target_value === null
        ? null
        : Number(existing.target_value);
    const prevCurrent =
      existing.current_value === null
        ? null
        : Number(existing.current_value);

    if (
      nextTarget !== null &&
      nextTarget > 0 &&
      nextCurrent !== null &&
      nextCurrent >= nextTarget &&
      (prevTarget === null ||
        prevCurrent === null ||
        prevCurrent < prevTarget ||
        prevTarget !== nextTarget)
    ) {
      targetReached = true;
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new KpiRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.update(clubId, kpiId, {
        name: input.name,
        metricKey: input.metricKey,
        targetValue: input.targetValue ?? undefined,
        currentValue: input.currentValue ?? undefined,
        period: input.period,
        status: input.status,
      });
      if (!row) {
        throw kpiNotFound(kpiId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        kpiId,
        correlationId,
      );
      await outbox.append(
        createKpiEvent(
          eventKey,
          {
            ...toKpi(row),
            previousStatus: from,
          },
          meta,
        ),
      );
      if (targetReached) {
        await outbox.append(
          createKpiEvent(
            "targetReached",
            toKpi(row),
            { ...meta, causationId: meta.correlationId },
          ),
        );
      }
      return row;
    });

    return toKpi(updated);
  }
}

export async function getKpiService(): Promise<KpiService> {
  return new KpiService(await getDatabaseClient());
}
