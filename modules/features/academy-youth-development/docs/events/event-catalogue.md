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
