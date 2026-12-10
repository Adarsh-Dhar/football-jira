import type { EventRegistry } from "../event-registry.ts";
import type { TactDomainEvent } from "../event.types.ts";

/**
 * Upstream fixture-matchweek events this module reacts to.
 * Game plans, opposition analyses and lineups are all keyed
 * to fixtures, so fixture lifecycle changes drive tactical
 * review work.
 */
export const FIXTURE_REACTION_EVENTS = [
  "fixt.fixture.scheduled",
  "fixt.fixture.rescheduled",
  "fixt.fixture.postponed",
  "fixt.fixture.reinstated",
  "fixt.fixture.cancelled",
] as const;

export interface ForeignAuditSink {
  write(entry: {
    eventId: string;
    eventName: string;
    clubId: string;
    aggregateType: string;
    aggregateId: string;
    correlationId: string;
    occurredAt: string;
    note: string;
  }): Promise<void>;
}

/**
 * Registers reactions to foreign fixture events drained from
 * fixt_event_outbox. Each reaction records a tactical-review
 * audit note so staff can see which fixture changes require
 * plan/lineup/analysis attention. Idempotent per event id.
 */
export function registerFixtureEventReactions(
  registry: EventRegistry,
  sink: ForeignAuditSink,
): void {
  const handler = async (event: TactDomainEvent) => {
    const note = `Tactical review required: ${event.eventName}`;
    await sink.write({
      eventId: event.eventId,
      eventName: `foreign:${event.eventName}`,
      clubId: event.clubId,
      aggregateType: "fixture",
      aggregateId: event.aggregateId,
      correlationId: event.correlationId,
      occurredAt: event.occurredAt,
      note,
    });
  };

  for (const name of FIXTURE_REACTION_EVENTS) {
    registry.register(name as never, handler);
  }
}
