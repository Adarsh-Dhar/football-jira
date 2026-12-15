import type { SqlClient } from "../../../academy-youth-development/database/index.ts";
import { SquadAvailabilityRepository } from "../../repositories/availability.repository.ts";
import { SquadSelectionRepository } from "../../repositories/selection.repository.ts";
import { EventOutboxWriter } from "../../repositories/event-outbox.repository.ts";
import { claimEvent } from "../consumer-helpers.ts";
import type { ConsumedEvent } from "../consumer-helpers.ts";
import { createSelectionEvent } from "../selections.events.ts";
import type { SquadEventName } from "../event-names.ts";
import type { EventRegistry } from "../event-registry.ts";
import type { SquadEventHandler } from "../event-handler.types.ts";

const CONSUMER = "squad-player-coordination";

/**
 * Reverse-direction contract: injury, eligibility/suspension
 * and contracts modules emit these events when a squad player
 * becomes unavailable or available again. Squad only consumes
 * availability-level signals - never medical detail.
 *
 *   injury.player.injured      -> availability 'unavailable' (source injury)
 *   injury.player.cleared      -> availability 'available'   (source injury)
 *   injury.player.returned     -> availability 'available'   (source injury)
 *   suspension.player.suspended-> availability 'unavailable' (source suspension)
 *   suspension.player.reinstated->availability 'available'   (source suspension)
 *   elig.suspension.activated  -> availability 'unavailable' (source suspension)
 *   elig.suspension.served     -> availability 'available'   (source suspension)
 *   elig.suspension.overturned -> availability 'available'   (source suspension)
 *   ctr.player.released        -> availability 'unavailable' (source contracts)
 *   ctr.loan.*                 -> availability signal only  (source contracts)
 */
export const EXTERNAL_SQUAD_EVENTS = [
  "injury.player.injured",
  "injury.player.cleared",
  "injury.player.returned",
  "suspension.player.suspended",
  "suspension.player.reinstated",
  "elig.suspension.activated",
  "elig.suspension.served",
  "elig.suspension.overturned",
  "ctr.player.released",
  "ctr.loan.started",
  "ctr.loan.completed",
] as const;

/** elig.* event names are matched by prefix below. */
const ELIGIBILITY_PREFIX = "elig.";

interface AvailabilitySignal {
  availabilityStatus: "available" | "restricted" | "unavailable";
  sourceModule: string;
}

const SIGNAL_BY_EVENT: Record<string, AvailabilitySignal> = {
  "injury.player.injured": {
    availabilityStatus: "unavailable",
    sourceModule: "injury",
  },
  "injury.player.cleared": {
    availabilityStatus: "available",
    sourceModule: "injury",
  },
  "injury.player.returned": {
    availabilityStatus: "available",
    sourceModule: "injury",
  },
  "suspension.player.suspended": {
    availabilityStatus: "unavailable",
    sourceModule: "suspension",
  },
  "suspension.player.reinstated": {
    availabilityStatus: "available",
    sourceModule: "suspension",
  },
  // Canonical event names published by the suspension module.
  "elig.suspension.activated": {
    availabilityStatus: "unavailable",
    sourceModule: "suspension",
  },
  "elig.suspension.served": {
    availabilityStatus: "available",
    sourceModule: "suspension",
  },
  "elig.suspension.overturned": {
    availabilityStatus: "available",
    sourceModule: "suspension",
  },
  "ctr.player.released": {
    availabilityStatus: "unavailable",
    sourceModule: "contracts",
  },
  "ctr.loan.started": {
    availabilityStatus: "unavailable",
    sourceModule: "contracts",
  },
  "ctr.loan.completed": {
    availabilityStatus: "available",
    sourceModule: "contracts",
  },
};

function signalForEvent(eventName: string): AvailabilitySignal | null {
  const direct = SIGNAL_BY_EVENT[eventName];
  if (direct) {
    return direct;
  }
  if (eventName.startsWith(ELIGIBILITY_PREFIX)) {
    // Eligibility events: suspensions/cards make a player
    // unavailable; clearance/reinstatement restores them.
    const unavailable =
      eventName.includes("suspend") ||
      eventName.includes("ban") ||
      eventName.includes("restrict");
    return {
      availabilityStatus: unavailable ? "unavailable" : "available",
      sourceModule: "suspension",
    };
  }
  return null;
}

function payloadString(
  payload: unknown,
  key: string,
): string | undefined {
  if (payload && typeof payload === "object") {
    const value = (payload as Record<string, unknown>)[key];
    return typeof value === "string" ? value : undefined;
  }
  return undefined;
}

/**
 * Registers consumers that translate foreign availability
 * events into squad_availability rows and flag any proposed /
 * confirmed selections that now conflict with the player's
 * availability.
 */
export function registerExternalStatusConsumers(
  registry: EventRegistry,
  db: SqlClient,
): () => void {
  const availability = new SquadAvailabilityRepository(db);
  const selections = new SquadSelectionRepository(db);
  const outbox = new EventOutboxWriter(db);

  const handler: SquadEventHandler = async (event) => {
    const signal = signalForEvent(event.eventName);
    if (!signal) {
      return;
    }

    const playerId =
      payloadString(event.payload, "playerId") ?? event.aggregateId;
    if (!playerId) {
      return;
    }

    // Consumer-side idempotency: each foreign event is claimed
    // once per consumer.
    if (
      !(await claimEvent(
        db,
        CONSUMER,
        event as unknown as ConsumedEvent,
      ))
    ) {
      return;
    }

    // Supersede only this source's previous record and write the new
    // signal. Records from other sources stay current, so clearing
    // an injury can never lift an active suspension.
    await availability.supersedeCurrentForPlayerSource(
      event.clubId,
      playerId,
      signal.sourceModule,
    );
    await availability.create({
      clubId: event.clubId,
      playerId,
      availabilityStatus: signal.availabilityStatus,
      sourceModule: signal.sourceModule,
      effectiveFrom: new Date().toISOString().slice(0, 10),
    });

    // Flag selection problems: proposed/confirmed selections for
    // a now-unavailable player are surfaced via a domain event so
    // selectors and approvers can react.
    if (signal.availabilityStatus === "unavailable") {
      const { rows } = await selections.list(event.clubId, {
        playerId,
        status: undefined,
        page: 1,
        limit: 100,
      });
      const affected = rows.filter(
        (row) => row.status === "proposed" || row.status === "confirmed",
      );

      for (const selection of affected) {
        const flagged = createSelectionEvent(
          "flagged",
          {
            selectionId: selection.id,
            fixtureId: selection.fixture_id,
            playerId,
            reason: "player_unavailable",
            availabilityStatus: signal.availabilityStatus,
            sourceEvent: event.eventName,
          },
          {
            clubId: event.clubId,
            aggregateType: "selection",
            aggregateId: selection.id,
            correlationId: event.correlationId,
            actorId: event.actorId,
            causationId: event.eventId,
          },
        );
        await outbox.append(flagged);
      }
    }
  };

  // Foreign event names are wider than SquadEventName; cast per
  // element the same way the academy external-status consumer does.
  const names = EXTERNAL_SQUAD_EVENTS.map(
    (name) => name as SquadEventName,
  );

  // elig.* names are open-ended; register the concrete eligibility
  // events the suspension module is expected to emit.
  // Legacy aliases are kept so already-queued events still apply.
  const eligNames = [
    "elig.suspension.imposed",
    "elig.suspension.lifted",
    "elig.card.suspended",
    "elig.card.reinstated",
  ].map((name) => name as SquadEventName);

  const unregisterExact = names.map((name) =>
    registry.register(name, handler),
  );
  const unregisterElig = eligNames.map((name) =>
    registry.register(name, handler),
  );

  return () => {
    unregisterExact.forEach((remove) => remove());
    unregisterElig.forEach((remove) => remove());
  };
}
