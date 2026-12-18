import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import type { AcademyDomainEvent } from "../../academy-youth-development/events/index.ts";
import { ChangeEventService } from "../services/change-event.service.ts";

const CONSUMER = "change-impact-engine";

/**
 * Foreign events this module reacts to. Each academy event is
 * mapped onto an impact change_type so rules and workflow
 * templates can trigger on it.
 */
export const FOREIGN_EVENT_MAP: Record<string, string> = {
  "academy.player.promoted": "player.promoted",
  "academy.player.status_changed": "player.status_changed",
  "academy.guardian.verification_failed":
    "guardian.verification_failed",
  "academy.consent.withdrawn": "consent.withdrawn",
  "academy.consent.expired": "consent.expired",
  "academy.team.archived": "team.archived",
  "academy.coach.qualification_expiring":
    "coach.qualification_expiring",
  "academy.training.session_cancelled":
    "training.session_cancelled",
  "academy.attendance.player_absent":
    "attendance.player_absent",
  "academy.attendance.threshold_reached":
    "attendance.threshold_reached",
  "academy.development.progression_review_due":
    "development.progression_review_due",
  "academy.trial.decision_recorded":
    "trial.decision_recorded",
  "academy.trial.converted_to_player":
    "trial.converted_to_player",
  "academy.registration.expired":
    "registration.expired",
  "academy.registration.eligibility_changed":
    "registration.eligibility_changed",
  "academy.agreement.expired": "contract.expired",
  "academy.agreement.terminated": "contract.terminated",
  "academy.pathway.transition_proposed":
    "pathway.transition_proposed",
  "academy.safeguarding.case_created":
    "safeguarding.case_created",
  "academy.document.expired": "document.expired",
  "academy.event.cancelled": "academy_event.cancelled",
  "academy.fixture.postponed": "fixture.postponed",
  "academy.fixture.cancelled": "fixture.cancelled",
  "academy.fixture.rescheduled": "fixture.rescheduled",
  // Fixture-matchweek-manager outbox event names. These are the
  // names the fixture module actually emits; without the mapping
  // they would arrive as raw `fixt.*` change types that no rule
  // or workflow template triggers on.
  "fixt.fixture.rescheduled": "fixture.rescheduled",
  "fixt.fixture.kickoff_changed": "fixture.kickoff_changed",
  "fixt.fixture.postponed": "fixture.postponed",
};

/**
 * Consumer idempotency: each consumer claims
 * (consumer, event_id) in the shared processed_events table.
 * A duplicate delivery returns false and the handler skips.
 */
async function claimEvent(
  db: SqlClient,
  event: AcademyDomainEvent,
): Promise<boolean> {
  const result = await db.query<{ id: string }>(
    `INSERT INTO processed_events (consumer, event_id, club_id)
     VALUES ($1, $2, $3)
     ON CONFLICT (consumer, event_id) DO NOTHING
     RETURNING id`,
    [CONSUMER, event.eventId, event.clubId],
  );
  return Boolean(result.rows[0]);
}

interface ForeignPayload {
  title?: string;
  playerId?: string;
  reason?: string;
  [key: string]: unknown;
}

/**
 * Academy domain-event consumer: turns foreign change events
 * into impact_change_events rows and lets rules/workflows
 * react. Wire into the academy event dispatcher at startup.
 */
export function createImpactForeignEventHandler(
  db: SqlClient,
) {
  return async (event: AcademyDomainEvent): Promise<void> => {
    const changeType = FOREIGN_EVENT_MAP[event.eventName];
    if (!changeType) {
      return;
    }

    if (!(await claimEvent(db, event))) {
      return;
    }

    const payload = (event.payload ?? {}) as ForeignPayload;
    const subject =
      payload.title ??
      payload.playerId ??
      event.aggregateId ??
      "unknown";

    const service = new ChangeEventService(db);
    await service.ingestExternal(event.clubId, {
      title: `${event.eventName} (${subject})`,
      sourceModule: "academy-youth-development",
      sourceRef: event.eventId,
      changeType,
      occurredAt: event.occurredAt,
      foreignEvent: event.eventName,
      foreignAggregate: `${event.aggregateType}:${event.aggregateId}`,
    });
  };
}
