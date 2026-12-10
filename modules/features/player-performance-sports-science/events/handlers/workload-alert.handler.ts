import type { SqlClient } from "../../../academy-youth-development/database/index.ts";
import type { EventRegistry } from "../event-registry.ts";
import type { PerfDomainEvent } from "../event.types.ts";
import { PERF_EVENT_NAMES } from "../event-names.ts";

export interface SquadAdvisorySink {
  write(entry: {
    clubId: string;
    playerId?: string;
    alertId: string;
    alertType: string;
    severity: "info" | "warning";
    note: string;
  }): Promise<void>;
}

/**
 * Cross-module reaction: fatigue/workload alerts feed squad
 * selection. Squad selection itself lives in
 * fixture-matchweek-manager; this module cannot write to its
 * tables, so the handler records a squad-selection advisory
 * in perf_audit_logs for coaches and downstream consumers
 * (e.g. fixt.matchday_squad selection reviews) to act on.
 */
export function registerWorkloadAlertHandler(
  registry: EventRegistry,
  db: SqlClient,
): void {
  const handler = async (event: PerfDomainEvent) => {
    if (event.eventName !== PERF_EVENT_NAMES.workloadAlerts.created) {
      return;
    }

    const payload = event.payload as {
      id?: string;
      playerId?: string;
      alertType?: string;
    };

    await db.query(
      `INSERT INTO perf_audit_logs
         (club_id, actor_id, action, resource_type,
          resource_id, metadata)
       VALUES ($1, $2, $3, $4, $5, $6::jsonb)`,
      [
        event.clubId,
        event.actorId ?? null,
        "squad-selection-advisory",
        "workload_alert",
        payload.id ?? event.aggregateId,
        JSON.stringify({
          playerId: payload.playerId ?? null,
          alertType: payload.alertType ?? null,
          eventId: event.eventId,
          correlationId: event.correlationId,
          note:
            "Open workload/fatigue alert - review before finalising matchday squad selection",
        }),
      ],
    );
  };

  registry.register(
    PERF_EVENT_NAMES.workloadAlerts.created,
    handler,
  );
}
