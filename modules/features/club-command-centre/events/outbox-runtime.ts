import type { SqlClient } from "../database/index.ts";
import { EventRegistry } from "./event-registry.ts";
import { EventDispatcher } from "./event-dispatcher.ts";
import { CommandCentreEventBus } from "./event-bus.ts";
import { EventOutboxRelay } from "./event-outbox.ts";
import { PostgresEventOutboxRepository } from "../repositories/event-outbox.repository.ts";
import { registerAuditHandler } from "./handlers/audit.handler.ts";
import { registerReportingHandlers } from "./handlers/reporting.handler.ts";
import { CMD_EVENT_NAMES } from "./event-names.ts";
import { drainForeignOutboxes } from "./foreign-outbox.ts";
import { createForeignEventConsumer } from "./handlers/foreign-events.consumer.ts";
import type { CommandCentreDomainEvent } from "./event.types.ts";

/**
 * Builds the in-process event runtime used by the outbox
 * relay: the command-centre audit handler plus the report
 * generation consumer for cmd.report.requested.
 */
export function createClubCommandCentreEventRuntime(
  db: SqlClient,
): {
  bus: CommandCentreEventBus;
  relay: EventOutboxRelay;
  dispatchEvent: (
    event: CommandCentreDomainEvent,
  ) => Promise<void>;
  drainForeign: () => Promise<{
    processed: number;
    failed: number;
  }>;
} {
  const registry = new EventRegistry();

  registerAuditHandler(registry, {
    write: async (entry) => {
      await db.query(
        `INSERT INTO cmd_audit_logs
           (club_id, actor_id, actor_type, action, resource_type,
            resource_id, outcome, request_id, metadata)
         VALUES ($1, $2, 'system', $3, $4, $5, 'success', $6, $7::jsonb)`,
        [
          entry.clubId,
          entry.actorId ?? null,
          `event:${entry.eventName}`,
          entry.aggregateType,
          entry.aggregateId,
          entry.correlationId,
          JSON.stringify({
            eventId: entry.eventId,
            occurredAt: entry.occurredAt,
          }),
        ],
      );
    },
  });

  // Report generation is asynchronous: a requested report is
  // produced by the relay/job, then a cmd.report.generated (or
  // .failed) event is emitted back into the outbox.
  registry.register(
    CMD_EVENT_NAMES.reports.requested,
    async (event) => {
      const { ReportService } = await import(
        "../services/report.service.ts"
      );
      const service = new ReportService(db);
      const payload = (event.payload ?? {}) as {
        reportId?: string;
      };
      if (payload.reportId) {
        await service.processRequested(
          event.clubId,
          payload.reportId,
        );
      }
    },
  );

  const dispatcher = new EventDispatcher(registry);
  const bus = new CommandCentreEventBus(registry, dispatcher);
  const relay = new EventOutboxRelay(
    new PostgresEventOutboxRepository(db),
    dispatcher,
    `cmd-relay-${process.pid}`,
  );

  return {
    bus,
    relay,
    dispatchEvent: (event) => dispatcher.dispatch(event),
    drainForeign: () =>
      drainForeignOutboxes(db, createForeignEventConsumer(db)),
  };
}
