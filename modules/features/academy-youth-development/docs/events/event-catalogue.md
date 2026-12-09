# Event Catalogue

Domain events are named `academy.<domain>.<verb>` and defined in
`events/*.events.ts` + `events/event-names.ts`.

## Players
`player.created`, `player.archived`

## Guardians & consents
`guardian.created`, `guardian.updated`,
`consent.requested`, `consent.granted`, `consent.rejected`,
`consent.withdrawn`, `consent.expired`

## Teams & coaches
`team.created`, `team.updated`, `team.archived`,
`coach.created`

## Training & attendance
Training events via `training.events.ts`;
`attendance.submitted`, `attendance.recorded`, `attendance.updated`

## Development & assessments
`development.events.ts`; `assessment.created`,
`assessment.completed`, `assessment.published`

## Trials, registrations, contracts, pathways
`trial.scheduled`, `trial.rescheduled`, `trial.attended`;
`registration.created/submitted/approved/rejected/renewed/expired`;
`agreement.*` (created/approved/signed/rejected/renewed/expired/
terminated); `pathway.created` + transition events

## Safeguarding, documents, events, reports, notifications
`safeguarding.events.ts`; `document.uploaded/verified/rejected/
expired/deleted`; `event.created/updated/cancelled/completed`;
`report.requested/generated/failed`; `notification.requested/
dispatched`

## Integrations
`integrations.events.ts` — sync lifecycle events.

## Cross-module contract

### `academy.player.promoted` (outbound)
Emitted by `PathwayService.decideTransition` when a pathway
transition is **approved**. Consumed by the outbox relay and
delivered to:

- `squad-player-coordination` — adds the player to the target
  squad (`squad_memberships`) and opens onboarding tasks
  (kit, travel, PR, coaching introductions) in
  `squad_onboarding_tasks`.
- `contracts-transfers-registration` — drafts a professional
  contract (`ctr_contracts`, status `draft`) and opens a
  first-team registration task (`ctr_registrations`).
- `medical-performance-coordination` — requests a medical
  assessment (`medp_clearance_requests`,
  `request_type='promotion_medical'`). Only the player id and
  promotion date cross the boundary; no medical detail is
  exchanged.

Payload:

```json
{
  "playerId": "uuid",
  "transitionId": "uuid",
  "pathwayId": "uuid|null",
  "targetSquad": "stage name",
  "targetStageId": "uuid",
  "promotedAt": "ISO-8601"
}
```

Envelope fields (`eventId`, `clubId`, `occurredAt`,
`correlationId`) are on the event itself. Consumers deduplicate
by `(consumer, eventId)` in `processed_events`, so redelivery is
safe.

### Reverse direction (inbound to academy)
Other modules emit these when an academy-origin player is
injured, loaned or released. Academy consumes availability-level
signals only — never medical detail:

| Event | Academy effect |
| --- | --- |
| `squad.player.loan_started` | player status -> `inactive` |
| `squad.player.returned` | player status -> `active` |
| `ctr.player.released` | player status -> `inactive` |
| `ctr.loan.completed` | player status -> `active` |
| `injury.player.injured` | `player_availability` -> `unavailable` + audit record |
| `injury.player.cleared` / `injury.player.returned` | `player_availability` -> `available` + audit record |
| `squad.player.on_leave` | player status -> `inactive` + `player_availability` -> `unavailable` |
| `squad.player.leave_ended` | player status -> `active` + `player_availability` -> `available` |
| `suspension.player.suspended` | player status -> `inactive` + `player_availability` -> `unavailable` |
| `suspension.player.reinstated` | player status -> `active` + `player_availability` -> `available` |
| `discipline.fine_issued` | audit record only |

Payload must include `playerId` (academy player id); all other
fields are ignored. Handled by
`events/handlers/external-status.consumer.ts`.

### Delivery guarantees
`integrations.outbox-dispatch` (every minute) drains
`event_outbox` via `EventOutboxRelay`: atomic
`FOR UPDATE SKIP LOCKED` claiming, exponential retry through
`next_attempt_at`, `last_error` recorded, status `failed` after
retries are exhausted. Consumers are idempotent via
`processed_events`.
