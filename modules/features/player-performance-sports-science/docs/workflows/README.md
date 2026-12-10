# Workflows

## GPS data integration

External GPS/wearable systems push session summaries via
`POST /gps-imports` (status `pending`). The sports-science
pipeline processes them; `PATCH` moves the import to
`processed`/`failed` (`failed` can return to `pending`).
`processed` is terminal.

## Training load reporting

`POST /training-loads` records an authorised daily load per
player. Corrections use `PATCH`.

## Fatigue & workload alerts

Alerts (`open`) are raised manually or by sports-science
integrations. Lifecycle: `open -> acknowledged -> resolved`
(`open -> resolved` allowed). Creating an alert emits
`perf.workload_alert.created`, which the in-process handler
turns into a squad-selection advisory audit entry; squad
selection itself lives in `fixture-matchweek-manager`.

## Fitness testing

`POST /fitness-tests` schedules a test (`planned`).
`PATCH` moves it to `completed`/`cancelled` (terminal).
Results are recorded via `POST /fitness-results` against a
`testId` that must exist in the same club.

## Programmes / objectives / meetings / recovery

- Programmes: `draft -> active -> completed`.
- Objectives: `active -> achieved | dropped`.
- Review meetings: `scheduled -> held`.
- Recovery activities: `scheduled -> done | skipped`.

Terminal states reject further modification; every transition
emits a dedicated outbox event (`*.activated`, `*.completed`,
`*.achieved`, `*.held`, ...).

## Match performance summaries

`POST /match-summaries` stores an authorised summary
reference (`summaryRef`) for a fixture/player pair produced
by the sports-science system. No metric recomputation.
