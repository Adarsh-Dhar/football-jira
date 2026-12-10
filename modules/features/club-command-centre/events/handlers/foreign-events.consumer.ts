import type { SqlClient } from "../../database/index.ts";
import { NotificationRepository } from "../../repositories/notifications.repository.ts";
import type { CommandCentreDomainEvent } from "../event.types.ts";

/**
 * Foreign-event consumer: every sibling-module outbox event
 * drained by drainForeignOutboxes becomes a command-centre
 * notification so leadership sees cross-module activity in one
 * feed. processed_events claiming in foreign-outbox.ts makes
 * redelivery safe.
 */
export function createForeignEventConsumer(db: SqlClient) {
  const notifications = new NotificationRepository(db);
  return async (event: CommandCentreDomainEvent): Promise<void> => {
    const clubId = event.clubId;
    if (!clubId) {
      return;
    }
    const name = String(event.eventName ?? "unknown");
    const payload = (event.payload ?? {}) as Record<string, unknown>;
    const subject =
      String(payload.title ?? payload.name ?? payload.playerId ?? "") ||
      String(event.aggregateId ?? "");
    await notifications.create({
      clubId,
      title: `${name}${subject ? ` (${subject})` : ""}`,
      body: JSON.stringify(payload).slice(0, 500),
      severity: "info",
    });
  };
}
