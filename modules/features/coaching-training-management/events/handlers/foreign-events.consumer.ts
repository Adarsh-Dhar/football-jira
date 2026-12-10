import type { EventRegistry } from "../event-registry.ts";
import type { CoachDomainEvent } from "../event.types.ts";
import type { CoachEventHandler } from "../event-handler.types.ts";
import { COACH_FOREIGN_EVENT_NAMES } from "../event-names.ts";
import type { ForeignDomainEvent } from "../foreign-outbox.ts";
import {
  foreignPayloadRecord,
  foreignString,
} from "../foreign-outbox.ts";

export interface TrainingReviewSink {
  /**
   * Persists a review request. Implementations typically write
   * a coach_audit_logs row or enqueue a notification; the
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

function toForeign(
  event: CoachDomainEvent,
): ForeignDomainEvent {
  // The outbox relay dispatches the stored envelope verbatim;
  // foreign events share the same envelope shape, so the
  // dispatched object is already a ForeignDomainEvent.
  return event as unknown as ForeignDomainEvent;
}

function clubIdOf(event: ForeignDomainEvent): string | null {
  return typeof event.clubId === "string" && event.clubId.length > 0
    ? event.clubId
    : null;
}

/**
 * Consumes fixture schedule signals (rescheduled, kickoff
 * changed, postponed) and asks coaches to review upcoming
 * training plans. Fixture ids do not map 1:1 onto sessions, so
 * the reaction is a club-scoped review request rather than a
 * data mutation.
 */
export function registerFixtureEventConsumer(
  registry: EventRegistry,
  sink: TrainingReviewSink,
): void {
  const handler: CoachEventHandler = async (
    dispatched: CoachDomainEvent,
  ) => {
    const foreign = toForeign(dispatched);
    const clubId = clubIdOf(foreign);
    if (!clubId) {
      return;
    }

    const payload = foreignPayloadRecord(foreign);

    const fixtureId =
      foreignString(payload, "fixtureId") ??
      (typeof foreign.aggregateId === "string"
        ? foreign.aggregateId
        : undefined);

    await sink.requestReview({
      clubId,
      reason: "fixture_schedule_changed",
      sourceEventName:
        foreign.eventName ?? dispatched.eventName,
      sourceEventId: foreign.eventId ?? dispatched.eventId,
      aggregateType: foreign.aggregateType,
      aggregateId: fixtureId,
      details: {
        newKickoff: foreignString(payload, "newKickoff") ?? null,
        previousKickoff:
          foreignString(payload, "previousKickoff") ?? null,
      },
    });
  };

  // Foreign names are not part of CoachEventName; register
  // defensively via the registry's string-keyed map.
  const names = [
    COACH_FOREIGN_EVENT_NAMES.fixtureRescheduled,
    COACH_FOREIGN_EVENT_NAMES.fixtureKickoffChanged,
    COACH_FOREIGN_EVENT_NAMES.fixturePostponed,
  ] as never;

  registry.registerMany(names, handler);
}

/**
 * Consumes player availability/injury signals and asks coaches
 * to review session plans and attendance expectations for the
 * affected players.
 */
export function registerAvailabilityEventConsumer(
  registry: EventRegistry,
  sink: TrainingReviewSink,
): void {
  const handler: CoachEventHandler = async (
    dispatched: CoachDomainEvent,
  ) => {
    const foreign = toForeign(dispatched);
    const clubId = clubIdOf(foreign);
    if (!clubId) {
      return;
    }

    const payload = foreignPayloadRecord(foreign);

    const playerId =
      foreignString(payload, "playerId") ??
      (typeof foreign.aggregateId === "string"
        ? foreign.aggregateId
        : undefined);

    await sink.requestReview({
      clubId,
      reason: "player_availability_changed",
      sourceEventName:
        foreign.eventName ?? dispatched.eventName,
      sourceEventId: foreign.eventId ?? dispatched.eventId,
      aggregateType: foreign.aggregateType ?? "player",
      aggregateId: playerId,
      details: {
        availability: foreignString(payload, "availability") ?? null,
        injury: foreignString(payload, "injury") ?? null,
      },
    });
  };

  const names = [
    COACH_FOREIGN_EVENT_NAMES.playerAvailabilityChanged,
    COACH_FOREIGN_EVENT_NAMES.playerInjured,
    COACH_FOREIGN_EVENT_NAMES.playerRecovered,
  ] as never;

  registry.registerMany(names, handler);
}
