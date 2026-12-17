import type { SqlClient } from "../../database/index.ts";
import { NotificationRepository } from "../../repositories/notifications.repository.ts";
import type { CommandCentreDomainEvent } from "../event.types.ts";

/**
 * Internal plumbing events that must never surface in the
 * leadership inbox. These fire on every job tick (workflow runs,
 * dependency dispatches, report retries) and would bury real
 * club activity under hundreds of machine-generated rows.
 */
const INTERNAL_EVENT_PREFIXES = [
  "impact.", // change-impact engine workflow/assessment internals
  "dep.", // cross-department dependency dispatch internals
  "cmd.", // command centre's own report/job lifecycle events
] as const;

/**
 * Foreign-event consumer: every sibling-module outbox event
 * drained by drainForeignOutboxes becomes a command-centre
 * notification so leadership sees cross-module activity in one
 * feed. processed_events claiming in foreign-outbox.ts makes
 * redelivery safe. Internal infrastructure events (see
 * INTERNAL_EVENT_PREFIXES) are claimed but never notified.
 */
export function createForeignEventConsumer(db: SqlClient) {
  const notifications = new NotificationRepository(db);
  return async (event: CommandCentreDomainEvent): Promise<void> => {
    const clubId = event.clubId;
    if (!clubId) {
      return;
    }
    const name = String(event.eventName ?? "unknown");
    if (INTERNAL_EVENT_PREFIXES.some((p) => name.startsWith(p))) {
      return;
    }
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
