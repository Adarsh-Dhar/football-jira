import { randomUUID } from "node:crypto";

import type { SqlClient } from "../../academy-youth-development/database/database.types.ts";
import {
  INJURY_EVENT_NAMES,
  type InjuryDomainEvent,
  type InjuryEventName,
  type InjuryEventPayload,
} from "./injury.events.ts";

/**
 * Publishes injury domain events to the module outbox.
 * The academy outbox drain picks them up and delivers them
 * to academy consumers (availability signals only).
 */
export class InjuryEventPublisher {
  constructor(private readonly db: SqlClient) {}

  async publish(input: {
    clubId: string;
    eventName: InjuryEventName;
    playerId: string;
    payload?: Omit<InjuryEventPayload, "playerId">;
  }): Promise<InjuryDomainEvent> {
    const event: InjuryDomainEvent = {
      eventId: randomUUID(),
      eventName: input.eventName,
      eventVersion: 1,
      occurredAt: new Date().toISOString(),
      clubId: input.clubId,
      aggregateType: "player",
      aggregateId: input.playerId,
      payload: {
        playerId: input.playerId,
        ...input.payload,
      },
    };

    await this.db.query(
      `INSERT INTO injury_event_outbox
         (club_id, event_type, payload)
       VALUES ($1, $2, $3::jsonb)`,
      [input.clubId, input.eventName, JSON.stringify(event)],
    );

    return event;
  }

  playerInjured(
    clubId: string,
    playerId: string,
    detail?: { expectedReturnOn?: string; note?: string },
  ) {
    return this.publish({
      clubId,
      eventName: INJURY_EVENT_NAMES.playerInjured,
      playerId,
      payload: {
        availabilityStatus: "unavailable",
        expectedReturnOn: detail?.expectedReturnOn,
        note: detail?.note,
      },
    });
  }

  playerCleared(clubId: string, playerId: string) {
    return this.publish({
      clubId,
      eventName: INJURY_EVENT_NAMES.playerCleared,
      playerId,
      payload: { availabilityStatus: "available" },
    });
  }

  playerReturned(clubId: string, playerId: string) {
    return this.publish({
      clubId,
      eventName: INJURY_EVENT_NAMES.playerReturned,
      playerId,
      payload: { availabilityStatus: "available" },
    });
  }
}
