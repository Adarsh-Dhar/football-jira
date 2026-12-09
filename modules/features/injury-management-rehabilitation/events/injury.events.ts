/**
 * Injury-module domain events published to injury_event_outbox.
 * Academy consumes the availability-level signals; no clinical
 * detail crosses the boundary.
 */
export const INJURY_EVENT_NAMES = {
  playerInjured: "injury.player.injured",
  playerCleared: "injury.player.cleared",
  playerReturned: "injury.player.returned",
} as const;

export type InjuryEventName =
  (typeof INJURY_EVENT_NAMES)[keyof typeof INJURY_EVENT_NAMES];

export interface InjuryEventPayload {
  playerId: string;
  availabilityStatus?: "available" | "restricted" | "unavailable";
  expectedReturnOn?: string;
  note?: string;
}

export interface InjuryDomainEvent {
  eventId: string;
  eventName: InjuryEventName;
  eventVersion: number;
  occurredAt: string;
  clubId: string;
  aggregateType: string;
  aggregateId: string;
  payload: InjuryEventPayload;
}
