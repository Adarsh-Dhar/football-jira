import { randomUUID } from "node:crypto";

import {
  getDatabaseClient,
  withTransaction,
} from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  changeEventInvalidStatus,
  changeEventNotFound,
} from "../errors/index.ts";
import { createChangeEvent } from "../events/index.ts";
import type { ChangeEventRow } from "../repositories/index.ts";
import {
  ChangeEventRepository,
  toChangeEvent,
} from "../repositories/index.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import { ImpactEngineService } from "./impact-engine.service.ts";
import type {
  ChangeEventStatus,
  PagedResult,
} from "../types/index.ts";
import { paged } from "../types/index.ts";

const STATUS_ORDER: ChangeEventStatus[] = [
  "detected",
  "analysed",
  "actioned",
  "closed",
];

export function canTransitionChangeEvent(
  from: string,
  to: string,
): boolean {
  const fromIndex = STATUS_ORDER.indexOf(from as ChangeEventStatus);
  const toIndex = STATUS_ORDER.indexOf(to as ChangeEventStatus);
  return (
    fromIndex >= 0 && toIndex > fromIndex
  );
}

export interface ChangeEventListQuery {
  status?: string;
  changeType?: string;
  sourceModule?: string;
  sourceEntityId?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateChangeEventInput {
  title: string;
  sourceModule: string;
  sourceRef?: string;
  sourceEntityId?: string;
  changeType: string;
  details?: Record<string, unknown>;
  occurredAt?: string;
}

export interface IngestExternalInput
  extends CreateChangeEventInput {
  foreignEvent?: string;
  foreignAggregate?: string;
}

export class ChangeEventService {
  private readonly events: ChangeEventRepository;
  private readonly outbox: EventOutboxWriter;

  constructor(private readonly db: SqlClient) {
    this.events = new ChangeEventRepository(db);
    this.outbox = new EventOutboxWriter(db);
  }

  async list(
    clubId: string,
    query: ChangeEventListQuery,
  ): Promise<PagedResult<ReturnType<typeof toChangeEvent>>> {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;
    const { rows, total } = await this.events.list(clubId, {
      status: query.status,
      changeType: query.changeType,
      sourceModule: query.sourceModule,
      sourceEntityId: query.sourceEntityId,
      page,
      limit,
    });
    return paged(rows.map(toChangeEvent), total, page, limit);
  }

  async get(clubId: string, changeEventId: string) {
    const row = await this.events.findById(clubId, changeEventId);
    if (!row) {
      throw changeEventNotFound(changeEventId);
    }
    return toChangeEvent(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateChangeEventInput,
  ) {
    const created = await withTransaction(this.db, async (tx) => {
      const events = new ChangeEventRepository(tx);
      const row = await events.create({
        clubId,
        title: input.title,
        sourceModule: input.sourceModule,
        sourceRef: input.sourceRef,
        sourceEntityId: input.sourceEntityId,
        changeType: input.changeType,
        details: input.details,
        occurredAt: input.occurredAt,
      });

      await new EventOutboxWriter(tx).append(
        createChangeEvent(
          "detected",
          {
            changeEventId: row.id,
            title: row.title,
            sourceModule: row.source_module,
            changeType: row.change_type,
          },
          {
            clubId,
            aggregateType: "change_event",
            aggregateId: row.id,
            correlationId: randomUUID(),
            actorId,
          },
        ),
      );

      return row;
    });

    // Rule evaluation + workflow triggers run after the event
    // commits, inside their own transaction together with the
    // status advance to "analysed". A failing evaluation rolls
    // back every artefact it created, so the event stays
    // "detected" and a later ingest retry can evaluate it again
    // without producing duplicates.
    await this.evaluateAndAnalyse(clubId, created, actorId);

    // Return the post-evaluation row: callers (and the outbox
    // consumer's dedupe path) must see the "analysed" status, not
    // the stale "detected" snapshot taken before evaluation.
    const refreshed = await this.events.findById(clubId, created.id);
    return toChangeEvent(refreshed ?? created);
  }

  /**
   * Runs the impact engine for a persisted event and marks it
   * "analysed" - atomically. Any failure leaves the event in
   * "detected" with no partial assessments, action plans or
   * workflow runs, so ingestion can safely retry.
   */
  private async evaluateAndAnalyse(
    clubId: string,
    row: ChangeEventRow,
    actorId?: string,
  ): Promise<void> {
    await withTransaction(this.db, async (tx) => {
      const engine = new ImpactEngineService(tx);
      await engine.evaluateRules(clubId, row, actorId);

      const events = new ChangeEventRepository(tx);
      const updated = await events.update(clubId, row.id, {
        status: "analysed",
      });
      if (updated) {
        await new EventOutboxWriter(tx).append(
          createChangeEvent(
            "analysed",
            {
              changeEventId: updated.id,
              status: updated.status,
            },
            {
              clubId,
              aggregateType: "change_event",
              aggregateId: updated.id,
              correlationId: randomUUID(),
              actorId,
            },
          ),
        );
      }
    });
  }

  /**
   * Ingest a change event reported by another module (or an
   * external system). Idempotent on
   * (sourceModule, sourceRef, changeType): repeat deliveries
   * return the existing event.
   */
  async ingestExternal(
    clubId: string,
    input: IngestExternalInput,
  ) {
    const existing = await this.events.findBySource({
      clubId,
      sourceModule: input.sourceModule,
      sourceRef: input.sourceRef,
      changeType: input.changeType,
    });

    if (existing) {
      // A previously ingested event whose rule evaluation failed
      // is still "detected": retry the evaluation now instead of
      // returning it unevaluated forever. The engine's artefacts
      // commit atomically with the status advance, so a repeated
      // delivery cannot duplicate them.
      if (existing.status === "detected") {
        await this.evaluateAndAnalyse(clubId, existing);
        const refreshed = await this.events.findById(
          clubId,
          existing.id,
        );
        return {
          event: toChangeEvent(refreshed ?? existing),
          deduplicated: true,
        };
      }
      return { event: toChangeEvent(existing), deduplicated: true };
    }

    const event = await this.create(clubId, undefined, input);
    return { event, deduplicated: false };
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    changeEventId: string,
    input: Partial<CreateChangeEventInput> & {
      status?: ChangeEventStatus;
    },
  ) {
    const current = await this.events.findById(
      clubId,
      changeEventId,
    );
    if (!current) {
      throw changeEventNotFound(changeEventId);
    }

    if (
      input.status !== undefined &&
      input.status !== current.status &&
      !canTransitionChangeEvent(current.status, input.status)
    ) {
      throw changeEventInvalidStatus(
        current.status,
        input.status,
      );
    }

    const updated = await this.events.update(clubId, changeEventId, {
      title: input.title,
      sourceModule: input.sourceModule,
      sourceRef: input.sourceRef,
      sourceEntityId: input.sourceEntityId,
      changeType: input.changeType,
      details: input.details,
      occurredAt: input.occurredAt,
      status: input.status,
    });

    if (!updated) {
      throw changeEventNotFound(changeEventId);
    }

    const key =
      input.status === "closed"
        ? ("closed" as const)
        : input.status === "actioned"
          ? ("actioned" as const)
          : input.status === "analysed"
            ? ("analysed" as const)
            : undefined;

    if (key) {
      await this.outbox.append(
        createChangeEvent(
          key,
          {
            changeEventId: updated.id,
            status: updated.status,
          },
          {
            clubId,
            aggregateType: "change_event",
            aggregateId: updated.id,
            correlationId: randomUUID(),
            actorId,
          },
        ),
      );
    }

    return toChangeEvent(updated);
  }

  /** Internal helper: move an event forward without HTTP checks. */
  async advanceStatus(
    clubId: string,
    changeEventId: string,
    status: ChangeEventStatus,
  ): Promise<ChangeEventRow | null> {
    return this.events.update(clubId, changeEventId, { status });
  }
}

export async function getChangeEventService(): Promise<ChangeEventService> {
  return new ChangeEventService(await getDatabaseClient());
}
