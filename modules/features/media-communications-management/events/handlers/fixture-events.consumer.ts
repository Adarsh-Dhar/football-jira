import type { EventRegistry } from "../event-registry.ts";
import type { MediaDomainEvent } from "../event.types.ts";
import type { MediaEventHandler } from "../event-handler.types.ts";

/**
 * Fixture-matchweek events this module reacts to. Producer
 * names come from fixture-matchweek-manager/events/event-names.ts;
 * they are not part of this module's own event-name union, so
 * registration is done defensively via the registry's
 * string-keyed map.
 */
export const FIXTURE_FOREIGN_EVENT_NAMES = [
  "fixt.fixture.created",
  "fixt.fixture.updated",
  "fixt.fixture.scheduled",
  "fixt.fixture.rescheduled",
  "fixt.fixture.kickoff_changed",
  "fixt.fixture.postponed",
  "fixt.fixture.reinstated",
  "fixt.fixture.cancelled",
  "fixt.fixture.played",
  "fixt.matchday_squad.selected",
  "fixt.matchday_squad.updated",
  "fixt.matchday_squad.approved",
  "fixt.matchday_squad.rejected",
] as const;

export interface FixtureReviewSink {
  /**
   * Persists a review request for the operations team.
   * Implementations typically write an audit-log row; the
   * consumer never throws for unrecognised payloads.
   */
  requestReview(input: {
    clubId: string;
    reason: string;
    sourceEventName: string;
    sourceEventId?: string;
    aggregateType?: string;
    aggregateId?: string;
    details?: Record<string, unknown>;
  }): Promise<void>;
}

function payloadRecord(event: MediaDomainEvent): Record<string, unknown> {
  const payload = (event as { payload?: unknown }).payload;
  return typeof payload === "object" && payload !== null
    ? (payload as Record<string, unknown>)
    : {};
}

function str(record: Record<string, unknown>, key: string): string | null {
  const value = record[key];
  return typeof value === "string" && value.length > 0 ? value : null;
}

/**
 * Turns fixture schedule changes and matchday-squad decisions
 * into review requests for this module's operations workflows
 * (travel planning, catering headcount, kit preparation,
 * facility readiness, media coverage, matchday checklists).
 * The consumer never mutates foreign state and never cancels
 * paid bookings: every signal becomes a review task that an
 * authorised member of staff must action.
 */
export function registerFixtureEventConsumer(
  registry: EventRegistry,
  sink: FixtureReviewSink,
): void {
  const handler: MediaEventHandler = async (dispatched) => {
    const foreign = dispatched as unknown as {
      eventId?: string;
      eventName?: string;
      clubId?: string;
      aggregateType?: string;
      aggregateId?: string;
      payload?: unknown;
    };
    const clubId =
      typeof foreign.clubId === "string" && foreign.clubId.length > 0
        ? foreign.clubId
        : null;
    if (!clubId) {
      return;
    }

    const payload = payloadRecord(dispatched);
    const fixtureId =
      str(payload, "fixtureId") ??
      str(payload, "id") ??
      (typeof foreign.aggregateId === "string"
        ? foreign.aggregateId
        : undefined);

    const eventName =
      foreign.eventName ?? dispatched.eventName ?? "fixture_event";

    await sink.requestReview({
      clubId,
      reason: eventName.replace(/\./g, "_"),
      sourceEventName: eventName,
      sourceEventId: foreign.eventId ?? dispatched.eventId,
      aggregateType: foreign.aggregateType ?? "fixture",
      aggregateId: fixtureId ?? undefined,
      details: {
        opponent: str(payload, "opponent"),
        kickoffAt:
          str(payload, "kickoffAt") ?? str(payload, "newKickoff"),
        previousKickoff: str(payload, "previousKickoff"),
        homeAway: str(payload, "homeAway"),
        squadId: str(payload, "squadId") ?? str(payload, "matchdaySquadId"),
      },
    });
  };

  registry.registerMany(FIXTURE_FOREIGN_EVENT_NAMES as never, handler);
}
