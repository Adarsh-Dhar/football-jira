# MATCHDAY OS - features + driving the server with curl

Verified locally: Postgres 16 + the Express server, all 40 modules mounted, **46/46 calls in `demo.sh` return 200/201**, and it re-runs cleanly.

## Read this first - 2 blockers in the repo (both fixed in `matchday-curl-dev.patch`)

1. **No auth provider is wired.** Every module has its own copy of the auth middleware and nothing calls `configureAuthentication()` (only an academy test does). Out of the box every route fails. Fix: `dev-auth.ts` registers a static token (`dev-token`) in all 40 modules. It is skipped when `NODE_ENV=production`.
2. **Row-level security context is never set in 39 of 40 modules.** Only `academy-youth-development` runs requests inside `runWithClubContext()`. In the other 39, writes die with `new row violates row-level security policy` (500) and reads return empty. Fix: the patch makes each module's `requireClubContext()` do what academy's does. **Keep this fix in production; delete only `dev-auth.ts`.**

## Setup (once)

```bash
cd football-jira-main/modules
patch -p1 < /path/to/matchday-curl-dev.patch   # adds dev-auth.ts, imports it in index.ts, fixes RLS in 39 modules
cp .env.example .env                           # set DB_OWNER_PASSWORD / DB_APP_PASSWORD, keep the URLs' passwords in sync
npm install
npm run db:start && npm run db:migrate         # 487 migrations, 460 RLS tables
docker compose exec db psql -U matchday_owner -d matchday -c \
  "INSERT INTO clubs(id,name,slug) VALUES ('11111111-1111-4111-8111-111111111111','Demo FC','demo-fc')"
npm run dev                                    # http://localhost:4000
./demo.sh                                      # full demo (needs jq)
```

The `clubs` row is required: every table is scoped by `club_id`. Put `demo.sh` anywhere and run it.

## curl basics

```bash
B=http://localhost:4000/modules
H=(-H 'Authorization: Bearer dev-token' -H 'x-club-id: 11111111-1111-4111-8111-111111111111' -H 'Content-Type: application/json')

curl -s localhost:4000/health
curl -s "${H[@]}" $B/injury-management-rehabilitation/injuries                      # list  -> {data, meta}
curl -s "${H[@]}" -X POST $B/injury-management-rehabilitation/injuries \
  -H "Idempotency-Key: $(uuidgen)" \
  -d '{"playerId":"22222222-2222-4222-8222-222222222201","occurredOn":"2026-12-08","location":"Training ground","classificationRef":"ANKLE-SPRAIN-G2"}'
curl -s "${H[@]}" -X PATCH $B/injury-management-rehabilitation/injuries/<id> -d '{"status":"rehabilitating"}'
curl -s "${H[@]}" -X POST  $B/injury-management-rehabilitation/clearances/<id>/approve
```

Rules that apply everywhere:
- Headers: `Authorization: Bearer dev-token` and `x-club-id: <uuid>` (must be a UUID).
- Most `POST`s need an `Idempotency-Key` header (any unique string).
- Bodies are Zod `strictObject`: unknown fields are rejected with 400.
- Lists take `?page=&pageSize=` and return `{"data":[...],"meta":{"total","page","limit"}}`.
- Approval-type actions are `POST /<resource>/:id/approve|reject`.
- `playerId`/`injuryId` etc. are not foreign-keyed across modules, so any UUID works for demos; use returned ids to chain.

## What `demo.sh` exercises (all verified)

Squad -> fixtures/matchweek/kickoff change -> full injury lifecycle (incl. clearance approve) -> suspension/cards/eligibility/appeal -> discipline (category, policy approve, incident, sanction approve, notification, fine fund) -> team dinner (event, plan, RSVP, expense) -> finance -> contracts.

## All features (25 guide sections -> 40 backend modules, 1,618 endpoints)

| Guide section | Module (`/modules/<slug>`) | Endpoints | Resources |
|---|---|---|---|
| 1 Injury & Rehab | `injury-management-rehabilitation` | 50 | assessments, availability, clearances, injuries, milestones, rehab-plans, rehab-sessions, reports, return-to-training, staff-assignments, training-restrictions, treatment-plans |
| 2 Suspension & Eligibility | `suspension-player-eligibility-management` | 40 | appeals, card-events, eligibility-checks, internal-restrictions, reports, squad-alerts, suspension-matches, suspensions, threshold-rules |
| 3 Discipline & Fines | `player-discipline-fines-behaviour-management` | 44 | appeals, categories, exemptions, fine-fund-entries, incidents, policies, reports, sanction-notifications, sanctions |
| 4 Welfare | `player-welfare-personal-support` | 48 | career-development, check-ins, counselling-appointments, family-support, financial-education, grievances, language-support, profiles, relocation-assistance, retirement-transition, support-requests, workload-concerns |
| 5 Player PR & Branding | `player-pr-personal-branding-reputation` | 54 | asset-library, brand-partnerships, brand-profiles, briefings, content-calendar, image-rights-consents, media-appearances, media-requests, media-training, reputation-incidents, sponsor-obligations, statements |
| 6 Team Culture & Dinners | `team-culture-social-activities-team-bonding` | 48 | birthdays, celebrations, dietary-requirements, dinner-plans, events, expenses, feedback, recognitions, rsvps, social-budgets, traditions, transport |
| 7 Ethics & Compliance | `club-ethics-conduct-compliance` | 52 | acknowledgements, audit-actions, audits, declarations, gifts-hospitality, integrity-reports, investigations, policies, safeguarding-cases, training-completions, training-courses, whistleblowing-reports |
| 8 Governance | `club-structure-hierarchy-governance` | 44 | board-reports, decision-rights, delegations, governance-calendar, org-changes, organisation-units, policies, raci-assignments, role-assignments, roles |
| 9 Player Relations | `player-relations-management` | 52 | agent-communications, concerns-requests, contract-discussions, development-objectives, exit-interviews, feedback-sessions, grievances, leadership-group, meetings, mentoring, recognitions, survey-responses, surveys |
| 10 Contracts & Transfers | `contracts-transfers-registration` | 39 | agents, contracts, loans, obligations, registrations, renewals, transfer-windows, transfers, work-permits |
| 11 Recruitment & Scouting | `recruitment-scouting-talent-identification` | 44 | approvals, due-diligence, medical-requests, meetings, reports, scouting-assignments, scouting-reports, shortlists, targets, trials |
| 12 Academy & Youth | `academy-youth-development` | 195 | assessments, attendance, coaches, contracts, development-plans, documents, education, events, fixtures, guardian-consents, guardians, pathways, placements, players, registrations, reports, safeguarding, scholarships, teams, training-sessions, trials |
| 13 Performance & Sports Science | `player-performance-sports-science` | 40 | fitness-results, fitness-tests, gps-imports, match-summaries, objectives, programmes, recovery-activities, review-meetings, training-loads, workload-alerts |
| 14 Finance | `finance-budgets-club-expenditure` | 44 | budget-lines, budgets, expenditures, expense-reports, financial-reports, fine-fund-ledger, invoices, purchase-requests, suppliers |
| 15 Facilities | `facilities-infrastructure-maintenance` | 42 | assets, bookings, cleaning-schedules, contractors, facilities, incidents, inspections, maintenance-schedules, repair-requests, vehicles |
| 16 Travel & Relocation | `travel-logistics-management` | 38 | bookings, disruptions, equipment-shipments, itineraries, transfers, travel-documents, travel-safety-plans, traveller-manifest, trips |
|  | `travel-accommodation-relocation` | 34 | accommodations, family-travel, housing-support, relocation-cases, relocation-tasks, reservations, room-allocations, visa-applications |
| 17 Events & Community | `club-events-hospitality-community-engagement` | 34 | appearances, event-reports, events, expenditure, guests, hospitality-packages, partners, registrations |
| 18 Media & Marketing | `media-marketing-club-communications` | 38 | approvals, calendar-entries, campaigns, content-items, crisis-cases, interviews, performance-reports, production-requests |
|  | `media-communications-management` | 19 | accreditations, media-requests, press-conferences, statements |
| 19 Competition Admin | `match-officials-competition-administration` | 42 | admin-reports, appeal-deadlines, competition-registrations, competition-rules, correspondence, deadlines, disciplinary-notices, eligibility-checks, match-documents, match-officials |
| 20 Security & Risk | `security-safety-risk-management` | 32 | access-passes, incidents, inspections, procedures, risks, security-plans, visitors |
| 21 Staff & HR | `staff-management-human-resources` | 56 | contracts, department-transfers, disciplinary-cases, documents, feedback, grievances, leave-requests, offboarding-tasks, onboarding-tasks, performance-reviews, shifts, staff, training-records |
| 22 Internal Comms | `communication-internal-collaboration` | 33 | acknowledgements, action-items, announcements, escalations, meetings, message-threads, shared-documents |
| 23 Season Planning | `season-planning-long-term-strategy` | 32 | budget-plans, calendar-entries, initiatives, objectives, reviews, seasons, squad-plans |
| 24 SOPs & Handbook | `club-knowledge-standard-operating-procedures` | 28 | acknowledgements, checklists, document-versions, documents, procedures, templates |
| 25 AI Operations | `ai-football-operations-intelligence` | 18 | agents, briefings, queries, suggestions |
|  | `ai-manager-automation` | 15 | automation-rules, proposed-actions, workflow-runs |
| Core (original 15) | `club-command-centre` | 24 | briefings, calendar-events, kpis, notifications, reports, widgets |
|  | `fixture-matchweek-manager` | 30 | competitions, fixtures, kickoff-changes, match-reports, matchday-squads, matchweek-tasks, matchweeks |
|  | `squad-player-coordination` | 34 | availability, calendars, emergency-contacts, memberships, onboarding-tasks, players, selections, squads |
|  | `coaching-training-management` | 34 | attendance, coach-assignments, development-objectives, drills, session-plans, sessions, training-groups, training-programmes |
|  | `tactical-strategy-decision-management` | 42 | decision-options, decisions, formations, game-plans, lineups, opposition-analyses, player-roles, set-pieces, video-sessions |
|  | `medical-performance-coordination` | 42 | appointments, availability-feed, clearance-requests, coordination-tasks, matchday-cover, screening-schedules, staff-rosters, supplies, system-links, treatment-rooms |
|  | `nutrition-catering-management` | 36 | catering-orders, dietary-requirements, feedback, matchday-catering, meal-plans, menus, stock-items, supplement-approvals |
|  | `kit-equipment-management` | 34 | issues, items, laundry-batches, matchday-kit-plans, orders, readiness-checklists, repairs, stock-levels |
|  | `matchday-operations-incident-centre` | 20 | checklist-items, emergency-procedures, incidents, matchday-plans |
|  | `department-management` | 20 | cross-department-requests, departments, members, objectives, responsibilities |
|  | `cross-department-dependency-engine` | 17 | dependencies, dependency-rules, event-types, occurrences |
|  | `change-impact-engine` | 30 | action-plans, affected-modules, change-events, impact-assessments, rules, workflow-runs, workflow-templates |

Every endpoint with a ready-to-paste curl and a schema-generated body: **`endpoint-catalog.md`**.

## Caveats (honest)

- I auto-called all 720 parameter-free GET/POST endpoints with generated bodies: 665 succeeded. The rest were dependency/enum issues, not crashes: parent record missing (404, e.g. impact assessment needs a change event first), free-text enums that need a real value (e.g. `availabilityStatus` = `available|restricted|unavailable`, `cardType` = `yellow|red|second_yellow`), and 6 academy POSTs (500 `ACADEMY_DATABASE_ERROR`) that need real FK ids (player, team, guardian) created first.
- `/:id` endpoints need ids returned by earlier creates; `demo.sh` shows the chaining pattern.
- AI modules need `GEMINI_API_KEY`; academy documents need a multipart upload; academy providers default to contract mode (set `ACADEMY_PROVIDER_MODE=local` for dev).
- `dev-token` grants every permission. Dev only.
