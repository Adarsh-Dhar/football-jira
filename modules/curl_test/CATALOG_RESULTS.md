# Full Endpoint Catalog — Curl Results

- Generated: 2026-12-11 11:19:32
- Server: `http://localhost:4000/modules` (dev-auth token, demo club)
- Requests run: **1618** (720 parameter-free, 898 parameterized)
- 2xx/3xx: **1391** | non-2xx: **227**

## Status distribution

| Status | Count |
|---|---|
| 200 | 1069 |
| 201 | 321 |
| 202 | 1 |
| 400 | 34 |
| 404 | 147 |
| 409 | 12 |
| 422 | 34 |

## Per-module summary

| Module | Total | OK | 4xx | 5xx/ERR |
|---|---|---|---|---|
| academy-youth-development | 195 | 139 | 56 | 0 |
| ai-football-operations-intelligence | 18 | 17 | 1 | 0 |
| ai-manager-automation | 15 | 15 | 0 | 0 |
| change-impact-engine | 30 | 21 | 9 | 0 |
| club-command-centre | 24 | 24 | 0 | 0 |
| club-ethics-conduct-compliance | 52 | 47 | 5 | 0 |
| club-events-hospitality-community-engagement | 34 | 31 | 3 | 0 |
| club-knowledge-standard-operating-procedures | 28 | 23 | 5 | 0 |
| club-structure-hierarchy-governance | 44 | 39 | 5 | 0 |
| coaching-training-management | 34 | 21 | 13 | 0 |
| communication-internal-collaboration | 33 | 33 | 0 | 0 |
| contracts-transfers-registration | 39 | 36 | 3 | 0 |
| cross-department-dependency-engine | 17 | 15 | 2 | 0 |
| department-management | 20 | 14 | 6 | 0 |
| facilities-infrastructure-maintenance | 42 | 41 | 1 | 0 |
| finance-budgets-club-expenditure | 44 | 35 | 9 | 0 |
| fixture-matchweek-manager | 30 | 20 | 10 | 0 |
| injury-management-rehabilitation | 50 | 40 | 10 | 0 |
| kit-equipment-management | 34 | 32 | 2 | 0 |
| match-officials-competition-administration | 42 | 34 | 8 | 0 |
| matchday-operations-incident-centre | 20 | 20 | 0 | 0 |
| media-communications-management | 19 | 19 | 0 | 0 |
| media-marketing-club-communications | 38 | 38 | 0 | 0 |
| medical-performance-coordination | 42 | 38 | 4 | 0 |
| nutrition-catering-management | 36 | 35 | 1 | 0 |
| player-discipline-fines-behaviour-management | 44 | 37 | 7 | 0 |
| player-performance-sports-science | 40 | 37 | 3 | 0 |
| player-pr-personal-branding-reputation | 54 | 44 | 10 | 0 |
| player-relations-management | 52 | 50 | 2 | 0 |
| player-welfare-personal-support | 48 | 46 | 2 | 0 |
| recruitment-scouting-talent-identification | 44 | 41 | 3 | 0 |
| season-planning-long-term-strategy | 32 | 32 | 0 | 0 |
| security-safety-risk-management | 32 | 32 | 0 | 0 |
| squad-player-coordination | 34 | 19 | 15 | 0 |
| staff-management-human-resources | 56 | 56 | 0 | 0 |
| suspension-player-eligibility-management | 40 | 29 | 11 | 0 |
| tactical-strategy-decision-management | 42 | 30 | 12 | 0 |
| team-culture-social-activities-team-bonding | 48 | 48 | 0 | 0 |
| travel-accommodation-relocation | 34 | 31 | 3 | 0 |
| travel-logistics-management | 38 | 32 | 6 | 0 |

## All routes

### academy-youth-development

| # | Method | Path | Status | Detail |
|---|---|---|---|---|
| 63 | GET | `/academy-youth-development/assessments/compare` | 200 |  |
| 64 | GET | `/academy-youth-development/assessments/templates` | 200 |  |
| 65 | POST | `/academy-youth-development/assessments/templates` | 201 |  |
| 66 | GET | `/academy-youth-development/assessments/players/:playerId/history` | 200 |  |
| 67 | POST | `/academy-youth-development/assessments/players/:playerId/:category` | 201 |  |
| 68 | GET | `/academy-youth-development/assessments` | 200 |  |
| 69 | POST | `/academy-youth-development/assessments` | 404 | {"error":"Player not found","code":"ACADEMY_PLAYER_NOT_FOUND","details":{"playerId":"a9c52118-0d06-4891-bead-80b39ee3247e"},"requestId":"dcf885c6-c93f-4163-97b2-ae905a4c3227"} |
| 70 | GET | `/academy-youth-development/assessments/:assessmentId` | 200 |  |
| 71 | PATCH | `/academy-youth-development/assessments/:assessmentId` | 200 |  |
| 75 | GET | `/academy-youth-development/attendance/report` | 200 |  |
| 76 | GET | `/academy-youth-development/attendance/players/:playerId/history` | 200 |  |
| 77 | GET | `/academy-youth-development/attendance/teams/:teamId/summary` | 200 |  |
| 78 | GET | `/academy-youth-development/attendance` | 200 |  |
| 79 | POST | `/academy-youth-development/attendance` | 404 | {"error":"Attendance register not found","code":"ACADEMY_ATTENDANCE_REGISTER_MISSING","details":{"sessionId":"(none scheduled)"},"requestId":"bdf3ea52-e6b7-46fd-b794-1fd5faab22e1"} |
| 80 | PATCH | `/academy-youth-development/attendance/:attendanceId` | 200 |  |
| 84 | GET | `/academy-youth-development/coaches` | 200 |  |
| 85 | POST | `/academy-youth-development/coaches` | 201 |  |
| 86 | GET | `/academy-youth-development/coaches/:coachId` | 200 |  |
| 87 | PATCH | `/academy-youth-development/coaches/:coachId` | 200 |  |
| 88 | GET | `/academy-youth-development/coaches/:coachId/teams` | 200 |  |
| 89 | POST | `/academy-youth-development/coaches/:coachId/qualifications` | 201 |  |
| 90 | PATCH | `/academy-youth-development/coaches/:coachId/qualifications/:qualificationId` | 200 |  |
| 94 | POST | `/academy-youth-development/contracts/webhooks/docusign` | 202 |  |
| 95 | GET | `/academy-youth-development/contracts` | 200 |  |
| 96 | POST | `/academy-youth-development/contracts` | 201 |  |
| 97 | GET | `/academy-youth-development/contracts/:agreementId` | 200 |  |
| 98 | PATCH | `/academy-youth-development/contracts/:agreementId` | 200 |  |
| 99 | POST | `/academy-youth-development/contracts/:agreementId/submit` | 200 |  |
| 100 | POST | `/academy-youth-development/contracts/:agreementId/approve` | 200 |  |
| 101 | POST | `/academy-youth-development/contracts/:agreementId/reject` | 400 | {"error":"Decision must be 'rejected'","code":"validation_error","requestId":"da6e5d96-cba0-4504-b118-39131a69b0f5"} |
| 102 | POST | `/academy-youth-development/contracts/:agreementId/send-for-signature` | 200 |  |
| 103 | GET | `/academy-youth-development/contracts/:agreementId/signature-status` | 200 |  |
| 104 | POST | `/academy-youth-development/contracts/:agreementId/renewals` | 400 | {"error":"Cannot renew an agreement in status 'sent_for_signature'","code":"validation_error","requestId":"1af5017a-9b25-479d-8431-75fdc000bc44"} |
| 105 | POST | `/academy-youth-development/contracts/:agreementId/terminate` | 200 |  |
| 109 | GET | `/academy-youth-development/development-plans` | 200 |  |
| 110 | POST | `/academy-youth-development/development-plans` | 404 | {"error":"Player not found","code":"ACADEMY_PLAYER_NOT_FOUND","details":{"playerId":"a9c52118-0d06-4891-bead-80b39ee3247e"},"requestId":"4c26c3e7-aa96-40ab-954a-295722ca3442"} |
| 111 | GET | `/academy-youth-development/development-plans/:planId` | 200 |  |
| 112 | PATCH | `/academy-youth-development/development-plans/:planId` | 200 |  |
| 113 | POST | `/academy-youth-development/development-plans/:planId/goals` | 201 |  |
| 114 | PATCH | `/academy-youth-development/development-plans/:planId/goals/:goalId` | 200 |  |
| 115 | POST | `/academy-youth-development/development-plans/:planId/goals/:goalId/complete` | 422 | {"error":"Cannot transition goal from not_started to achieved","code":"ACADEMY_DEVELOPMENT_GOAL_TRANSITION_INVALID","details":{"from":"not_started","to":"achieved"},"requestId":"0b037f34-4efb-4bea-96e1-4932a26afac5"} |
| 116 | POST | `/academy-youth-development/development-plans/:planId/reviews` | 201 |  |
| 117 | POST | `/academy-youth-development/development-plans/:planId/feedback` | 201 |  |
| 118 | GET | `/academy-youth-development/development-plans/:planId/history` | 200 |  |
| 122 | POST | `/academy-youth-development/documents/upload` | 400 | {"error":"No file was uploaded","code":"bad_request","requestId":"6b4ee108-db1a-4ef0-864a-d1002d8e278c"} |
| 123 | GET | `/academy-youth-development/documents/players/:playerId` | 200 |  |
| 124 | GET | `/academy-youth-development/documents` | 200 |  |
| 125 | POST | `/academy-youth-development/documents` | 422 | {"error":"Invalid document: a playerId or guardianId is required","code":"ACADEMY_DOCUMENT_INVALID","requestId":"2c812bfd-f5e7-4a21-957f-abb8406a8a83"} |
| 126 | GET | `/academy-youth-development/documents/:documentId` | 200 |  |
| 127 | POST | `/academy-youth-development/documents/:documentId/download-url` | 200 |  |
| 128 | PUT | `/academy-youth-development/documents/:documentId` | 400 | {"error":"No file was uploaded","code":"bad_request","requestId":"f4bad8a5-9c83-418a-a8da-e38d0c91bac6"} |
| 129 | POST | `/academy-youth-development/documents/:documentId/verify` | 200 |  |
| 130 | POST | `/academy-youth-development/documents/:documentId/reject` | 422 | {"error":"Document verification failed","code":"ACADEMY_DOCUMENT_VERIFICATION_FAILED","details":{"documentId":"c10f6671-a39b-44d6-8107-9b5325c488c6"},"requestId":"4639b8de-7f4a-4b33-b0c4-077e18b9ae37"} |
| 131 | PATCH | `/academy-youth-development/documents/:documentId/expiry` | 200 |  |
| 132 | GET | `/academy-youth-development/documents/:documentId/verification-history` | 200 |  |
| 136 | GET | `/academy-youth-development/education` | 200 |  |
| 137 | POST | `/academy-youth-development/education` | 404 | {"error":"Player not found","code":"ACADEMY_PLAYER_NOT_FOUND","details":{"playerId":"a9c52118-0d06-4891-bead-80b39ee3247e"},"requestId":"6314d9b2-bad7-4edc-9385-772f0dead858"} |
| 138 | GET | `/academy-youth-development/education/players/:playerId` | 200 |  |
| 139 | GET | `/academy-youth-development/education/:commitmentId` | 200 |  |
| 140 | PATCH | `/academy-youth-development/education/:commitmentId` | 200 |  |
| 141 | POST | `/academy-youth-development/education/:commitmentId/status` | 400 | {"error":"Cannot move commitment from 'active' to 'active'","code":"validation_error","requestId":"8bdbf053-0f29-41ca-a7c2-894496d7d049"} |
| 145 | GET | `/academy-youth-development/events/camps` | 200 |  |
| 146 | POST | `/academy-youth-development/events/camps` | 201 |  |
| 147 | GET | `/academy-youth-development/events/tournaments` | 200 |  |
| 148 | POST | `/academy-youth-development/events/tournaments` | 201 |  |
| 149 | GET | `/academy-youth-development/events/parent-meetings` | 200 |  |
| 150 | POST | `/academy-youth-development/events/parent-meetings` | 201 |  |
| 151 | GET | `/academy-youth-development/events/development-events` | 200 |  |
| 152 | POST | `/academy-youth-development/events/development-events` | 201 |  |
| 153 | GET | `/academy-youth-development/events` | 200 |  |
| 154 | POST | `/academy-youth-development/events` | 201 |  |
| 155 | GET | `/academy-youth-development/events/:eventId` | 200 |  |
| 156 | PATCH | `/academy-youth-development/events/:eventId` | 400 | {"error":"Cancelled events cannot be updated","code":"validation_error","requestId":"521e8431-ca1e-4c7a-9f5a-d8f32cf15cf7"} |
| 157 | POST | `/academy-youth-development/events/:eventId/cancel` | 400 | {"error":"Cannot cancel an event in status 'cancelled'","code":"validation_error","requestId":"4354c308-a710-44f0-bbaf-8de8fc7fc045"} |
| 158 | POST | `/academy-youth-development/events/:eventId/participants` | 400 | {"error":"Cannot register participants for a cancelled event","code":"validation_error","requestId":"f1087778-2e3e-4248-8b50-3fb52d5ead96"} |
| 159 | DELETE | `/academy-youth-development/events/:eventId/participants/:participantId` | 404 | {"error":"Participant not found","code":"not_found","details":{"participantId":"a9c52118-0d06-4891-bead-80b39ee3247e"},"requestId":"7e681b95-6d6f-4fd8-ae6e-96225f09b711"} |
| 163 | GET | `/academy-youth-development/fixtures` | 200 |  |
| 164 | POST | `/academy-youth-development/fixtures` | 201 |  |
| 165 | GET | `/academy-youth-development/fixtures/teams/:teamId` | 200 |  |
| 166 | GET | `/academy-youth-development/fixtures/:fixtureId` | 200 |  |
| 167 | PATCH | `/academy-youth-development/fixtures/:fixtureId` | 400 | {"error":"Cannot edit a fixture in status 'cancelled'","code":"validation_error","requestId":"0b904230-5aa1-4a26-b5fd-6f9f6dfd935d"} |
| 168 | POST | `/academy-youth-development/fixtures/:fixtureId/postpone` | 400 | {"error":"Cannot move fixture from 'cancelled' to 'postponed'","code":"validation_error","requestId":"35df07d0-53e0-498f-bcd5-b6f2affba633"} |
| 169 | POST | `/academy-youth-development/fixtures/:fixtureId/reschedule` | 400 | {"error":"scheduledAt is required","code":"validation_error","requestId":"bc720d14-fe25-46fa-8476-6f15b1a08a9b"} |
| 170 | POST | `/academy-youth-development/fixtures/:fixtureId/cancel` | 400 | {"error":"Cannot move fixture from 'cancelled' to 'cancelled'","code":"validation_error","requestId":"e9ee6efe-c3e9-48e3-91f8-7092a039084a"} |
| 171 | POST | `/academy-youth-development/fixtures/:fixtureId/result` | 400 | {"error":"Cannot move fixture from 'cancelled' to 'played'","code":"validation_error","requestId":"16a9be36-0c82-49d1-9bc1-f3eaf12f5a52"} |
| 175 | POST | `/academy-youth-development/guardian-consents` | 404 | {"error":"Player not found","code":"ACADEMY_PLAYER_NOT_FOUND","details":{"playerId":"a9c52118-0d06-4891-bead-80b39ee3247e"},"requestId":"da4432db-da9d-4f2f-ac35-db7ce01a8f0e"} |
| 176 | GET | `/academy-youth-development/guardian-consents/players/:playerId` | 200 |  |
| 177 | GET | `/academy-youth-development/guardian-consents/check` | 400 | {"error":"Query parameter validation failed","code":"validation_error","details":[{"code":"invalid_value","values":["photography","medical_treatment","activity_participation","data_processing","event_attendance","travel" |
| 178 | GET | `/academy-youth-development/guardian-consents/:consentId` | 404 | {"error":"Consent record not found","code":"not_found","details":{"consentId":"019e1f35-1d4e-48d0-b3c9-4abb01aeb885"},"requestId":"a89cb995-df3e-458b-b362-9b69894b8d26"} |
| 179 | PATCH | `/academy-youth-development/guardian-consents/:consentId` | 404 | {"error":"Consent record not found","code":"not_found","details":{"consentId":"019e1f35-1d4e-48d0-b3c9-4abb01aeb885"},"requestId":"17e45a08-3332-429e-aec9-7c924649aa45"} |
| 180 | POST | `/academy-youth-development/guardian-consents/:consentId/approve` | 404 | {"error":"Consent record not found","code":"not_found","details":{"consentId":"019e1f35-1d4e-48d0-b3c9-4abb01aeb885"},"requestId":"6b25b347-f96f-442d-9a2c-fff7edcb1fc6"} |
| 181 | POST | `/academy-youth-development/guardian-consents/:consentId/withdraw` | 404 | {"error":"Consent record not found","code":"not_found","details":{"consentId":"019e1f35-1d4e-48d0-b3c9-4abb01aeb885"},"requestId":"e7a1da97-5891-4e6b-bec6-04e7a27a830f"} |
| 182 | GET | `/academy-youth-development/guardian-consents/:consentId/history` | 404 | {"error":"Consent record not found","code":"not_found","details":{"consentId":"019e1f35-1d4e-48d0-b3c9-4abb01aeb885"},"requestId":"edc3bbab-8831-46e5-bb34-66791070cc63"} |
| 186 | GET | `/academy-youth-development/guardians` | 200 |  |
| 187 | POST | `/academy-youth-development/guardians` | 201 |  |
| 188 | GET | `/academy-youth-development/guardians/:guardianId` | 200 |  |
| 189 | PATCH | `/academy-youth-development/guardians/:guardianId` | 200 |  |
| 190 | POST | `/academy-youth-development/guardians/:guardianId/players` | 201 |  |
| 191 | DELETE | `/academy-youth-development/guardians/:guardianId/players/:playerId` | 200 |  |
| 192 | GET | `/academy-youth-development/guardians/:guardianId/players` | 200 |  |
| 193 | PATCH | `/academy-youth-development/guardians/:guardianId/contact-preferences` | 404 | {"error":"No active guardian-player relationships found","code":"not_found","requestId":"218c0d39-908c-450d-a5a2-b2d893171d08"} |
| 194 | POST | `/academy-youth-development/guardians/:guardianId/devices` | 201 |  |
| 198 | GET | `/academy-youth-development/pathways/players/:playerId/progression` | 200 |  |
| 199 | GET | `/academy-youth-development/pathways/players/:playerId/transitions` | 200 |  |
| 200 | POST | `/academy-youth-development/pathways/transitions` | 404 | {"error":"Player not found","code":"ACADEMY_PLAYER_NOT_FOUND","details":{"playerId":"a9c52118-0d06-4891-bead-80b39ee3247e"},"requestId":"edd93d2b-1abb-4386-92e8-836057e8eee3"} |
| 201 | POST | `/academy-youth-development/pathways/transitions/:transitionId/approve` | 404 | {"error":"Transition not found","code":"not_found","details":{"transitionId":"a9c52118-0d06-4891-bead-80b39ee3247e"},"requestId":"0b3d1682-aafa-4491-8b5c-c60a4b681f45"} |
| 202 | POST | `/academy-youth-development/pathways/transitions/:transitionId/reject` | 404 | {"error":"Transition not found","code":"not_found","details":{"transitionId":"a9c52118-0d06-4891-bead-80b39ee3247e"},"requestId":"38fb8a70-8c0b-46b0-9148-a49727da9ce7"} |
| 203 | GET | `/academy-youth-development/pathways` | 200 |  |
| 204 | POST | `/academy-youth-development/pathways` | 409 | {"error":"A pathway with this name already exists","code":"conflict","details":{"pathwayId":"a95b9093-4c4a-4fe4-8884-136ec534cb34"},"requestId":"fcd2dd30-239c-4daf-8f5f-aa8467304f77"} |
| 205 | GET | `/academy-youth-development/pathways/:pathwayId` | 200 |  |
| 206 | PATCH | `/academy-youth-development/pathways/:pathwayId` | 200 |  |
| 207 | POST | `/academy-youth-development/pathways/:pathwayId/stages` | 400 | {"error":"A stage with order 1 already exists","code":"validation_error","requestId":"993ee3b4-183a-4421-90bb-714a335c8dd0"} |
| 208 | PATCH | `/academy-youth-development/pathways/:pathwayId/stages/:stageId` | 422 | {"error":"Invalid pathway stage: a9c52118-0d06-4891-bead-80b39ee3247e","code":"ACADEMY_PATHWAY_STAGE_INVALID","details":{"stage":"a9c52118-0d06-4891-bead-80b39ee3247e"},"requestId":"d2763d26-7969-483b-8ebb-ae67bcf6fcb7"} |
| 212 | GET | `/academy-youth-development/placements` | 200 |  |
| 213 | POST | `/academy-youth-development/placements` | 404 | {"error":"Player not found","code":"ACADEMY_PLAYER_NOT_FOUND","details":{"playerId":"a9c52118-0d06-4891-bead-80b39ee3247e"},"requestId":"c88baedf-5e44-4bb0-af97-354f168f8faa"} |
| 214 | GET | `/academy-youth-development/placements/players/:playerId` | 200 |  |
| 215 | GET | `/academy-youth-development/placements/:placementId` | 200 |  |
| 216 | PATCH | `/academy-youth-development/placements/:placementId` | 200 |  |
| 217 | POST | `/academy-youth-development/placements/:placementId/approve` | 400 | {"error":"Cannot move placement from 'rejected' to 'approved'","code":"validation_error","requestId":"93d94b1a-5271-4fc6-aba0-6bbc68e68758"} |
| 218 | POST | `/academy-youth-development/placements/:placementId/reject` | 400 | {"error":"Cannot move placement from 'rejected' to 'rejected'","code":"validation_error","requestId":"c2cf78dc-db4e-4e99-9a38-bb60f3c98fc0"} |
| 219 | POST | `/academy-youth-development/placements/:placementId/activate` | 400 | {"error":"Cannot move placement from 'rejected' to 'active'","code":"validation_error","requestId":"f361fc4b-8069-49a6-a142-34b9888c8dcc"} |
| 220 | POST | `/academy-youth-development/placements/:placementId/complete` | 400 | {"error":"Cannot move placement from 'rejected' to 'completed'","code":"validation_error","requestId":"1e31deab-67a3-4590-bb9c-28549b61b862"} |
| 221 | POST | `/academy-youth-development/placements/:placementId/terminate` | 400 | {"error":"Cannot move placement from 'rejected' to 'terminated'","code":"validation_error","requestId":"248fdbd7-5f92-4add-81b2-51a054071d88"} |
| 225 | GET | `/academy-youth-development/players` | 200 |  |
| 226 | POST | `/academy-youth-development/players` | 201 |  |
| 227 | GET | `/academy-youth-development/players/:playerId` | 200 |  |
| 228 | PATCH | `/academy-youth-development/players/:playerId` | 200 |  |
| 229 | PATCH | `/academy-youth-development/players/:playerId/status` | 200 |  |
| 230 | GET | `/academy-youth-development/players/:playerId/teams` | 200 |  |
| 231 | GET | `/academy-youth-development/players/:playerId/history` | 200 |  |
| 232 | GET | `/academy-youth-development/players/:playerId/development` | 200 |  |
| 236 | GET | `/academy-youth-development/registrations/eligibility` | 400 | {"error":"Query parameter validation failed","code":"validation_error","details":[{"expected":"string","code":"invalid_type","path":["competitionId"],"message":"Invalid input: expected string, received undefined"}],"requ |
| 237 | GET | `/academy-youth-development/registrations` | 200 |  |
| 238 | POST | `/academy-youth-development/registrations` | 409 | {"error":"Player already has a registration for this season and category","code":"conflict","details":{"registrationId":"0fa9760c-8d5a-4461-b52e-e6d73257a7ab"},"requestId":"e54dafe8-ffb0-41ab-a786-32e95d52b693"} |
| 239 | GET | `/academy-youth-development/registrations/:registrationId` | 200 |  |
| 240 | PATCH | `/academy-youth-development/registrations/:registrationId` | 200 |  |
| 241 | POST | `/academy-youth-development/registrations/:registrationId/submit` | 200 |  |
| 242 | POST | `/academy-youth-development/registrations/:registrationId/approve` | 200 |  |
| 243 | POST | `/academy-youth-development/registrations/:registrationId/reject` | 400 | {"error":"Cannot reject an approved registration","code":"validation_error","requestId":"dfcceb8e-ae7a-448b-b6f8-b0d35e36ac2c"} |
| 244 | POST | `/academy-youth-development/registrations/:registrationId/renew` | 201 |  |
| 245 | GET | `/academy-youth-development/registrations/:registrationId/expiry` | 200 |  |
| 246 | POST | `/academy-youth-development/registrations/:registrationId/reconcile` | 200 |  |
| 250 | GET | `/academy-youth-development/reports/overview` | 200 |  |
| 251 | GET | `/academy-youth-development/reports/players` | 200 |  |
| 252 | GET | `/academy-youth-development/reports/teams` | 200 |  |
| 253 | GET | `/academy-youth-development/reports/attendance` | 200 |  |
| 254 | GET | `/academy-youth-development/reports/development` | 200 |  |
| 255 | GET | `/academy-youth-development/reports/assessments` | 200 |  |
| 256 | GET | `/academy-youth-development/reports/trials` | 200 |  |
| 257 | GET | `/academy-youth-development/reports/registrations` | 200 |  |
| 258 | GET | `/academy-youth-development/reports/coaches` | 200 |  |
| 259 | GET | `/academy-youth-development/reports/progression` | 200 |  |
| 263 | GET | `/academy-youth-development/safeguarding/cases` | 200 |  |
| 264 | POST | `/academy-youth-development/safeguarding/reports` | 201 |  |
| 265 | GET | `/academy-youth-development/safeguarding/cases/:caseId` | 200 |  |
| 266 | POST | `/academy-youth-development/safeguarding/cases/:caseId/assign` | 200 |  |
| 267 | PATCH | `/academy-youth-development/safeguarding/cases/:caseId` | 200 |  |
| 268 | POST | `/academy-youth-development/safeguarding/cases/:caseId/actions` | 201 |  |
| 269 | POST | `/academy-youth-development/safeguarding/cases/:caseId/reviews` | 201 |  |
| 270 | GET | `/academy-youth-development/safeguarding/cases/:caseId/audit` | 200 |  |
| 274 | GET | `/academy-youth-development/scholarships` | 200 |  |
| 275 | POST | `/academy-youth-development/scholarships` | 201 |  |
| 276 | GET | `/academy-youth-development/scholarships/players/:playerId` | 200 |  |
| 277 | GET | `/academy-youth-development/scholarships/:scholarshipId` | 200 |  |
| 278 | PATCH | `/academy-youth-development/scholarships/:scholarshipId` | 200 |  |
| 279 | POST | `/academy-youth-development/scholarships/:scholarshipId/decision` | 200 |  |
| 280 | POST | `/academy-youth-development/scholarships/:scholarshipId/renew` | 200 |  |
| 284 | GET | `/academy-youth-development/teams` | 200 |  |
| 285 | POST | `/academy-youth-development/teams` | 400 | {"error":"Unknown age group: demo ageGroup","code":"validation_error","requestId":"c02c42fd-d55d-456d-817a-facb972baa77"} |
| 286 | GET | `/academy-youth-development/teams/:teamId` | 200 |  |
| 287 | PATCH | `/academy-youth-development/teams/:teamId` | 200 |  |
| 288 | POST | `/academy-youth-development/teams/:teamId/players` | 201 |  |
| 289 | DELETE | `/academy-youth-development/teams/:teamId/players/:playerId` | 200 |  |
| 290 | POST | `/academy-youth-development/teams/:teamId/coaches` | 409 | {"error":"Database query failed","code":"ACADEMY_DATABASE_ERROR","requestId":"c0f97580-cbdb-4a05-8059-dc295d2d45b1"} |
| 291 | DELETE | `/academy-youth-development/teams/:teamId/coaches/:coachId` | 422 | {"error":"Invalid team roster","code":"ACADEMY_TEAM_INVALID_ROSTER","details":{"reason":"Coach is not currently assigned to this team"},"requestId":"f4c03c3d-2117-4fc3-8bb8-9b6c6b46570e"} |
| 292 | GET | `/academy-youth-development/teams/:teamId/roster` | 200 |  |
| 293 | GET | `/academy-youth-development/teams/:teamId/history` | 200 |  |
| 297 | GET | `/academy-youth-development/training-sessions` | 200 |  |
| 298 | POST | `/academy-youth-development/training-sessions` | 201 |  |
| 299 | GET | `/academy-youth-development/training-sessions/:sessionId` | 200 |  |
| 300 | PATCH | `/academy-youth-development/training-sessions/:sessionId` | 409 | {"error":"Training session is cancelled","code":"ACADEMY_TRAINING_SESSION_CANCELLED","details":{"sessionId":"cfafee80-4457-4cd6-a841-443dd2d2076a"},"requestId":"10260644-8af6-4a83-aadc-c99e883b4294"} |
| 301 | POST | `/academy-youth-development/training-sessions/:sessionId/cancel` | 409 | {"error":"Training session is cancelled","code":"ACADEMY_TRAINING_SESSION_CANCELLED","details":{"sessionId":"cfafee80-4457-4cd6-a841-443dd2d2076a"},"requestId":"5bff2d1a-b6e3-4c60-b313-3cbefec14d52"} |
| 302 | PUT | `/academy-youth-development/training-sessions/:sessionId/coaches` | 409 | {"error":"Training session is cancelled","code":"ACADEMY_TRAINING_SESSION_CANCELLED","details":{"sessionId":"cfafee80-4457-4cd6-a841-443dd2d2076a"},"requestId":"3b3804cb-17ba-4d40-8be3-f7055c977d0d"} |
| 303 | GET | `/academy-youth-development/training-sessions/:sessionId/participants` | 200 |  |
| 304 | POST | `/academy-youth-development/training-sessions/:sessionId/complete` | 400 | {"error":"Only scheduled or postponed sessions can be completed","code":"validation_error","requestId":"ef48338c-5708-4e72-b2c0-a80455aaf574"} |
| 308 | POST | `/academy-youth-development/trials/applications` | 409 | {"error":"Duplicate trial application","code":"ACADEMY_TRIAL_DUPLICATE_APPLICATION","details":{"trialId":"7f5234d4-b35b-4288-aef4-555631be4c39","email":"demo@example.com"}} |
| 309 | GET | `/academy-youth-development/trials` | 200 |  |
| 310 | GET | `/academy-youth-development/trials/:trialId` | 200 |  |
| 311 | POST | `/academy-youth-development/trials/:trialId/schedule` | 400 | {"error":"Cannot schedule a trial in status 'rejected'","code":"validation_error","requestId":"d8196da8-97a6-471c-9bf0-8c145659ad7f"} |
| 312 | POST | `/academy-youth-development/trials/:trialId/feedback/scout` | 400 | {"error":"Cannot record feedback for a trial in status 'rejected'","code":"validation_error","requestId":"826e563a-d474-4bca-9cd9-059f72ca0281"} |
| 313 | POST | `/academy-youth-development/trials/:trialId/feedback/coach` | 400 | {"error":"Cannot record feedback for a trial in status 'rejected'","code":"validation_error","requestId":"e3d6353e-a8cf-4d2f-bbcd-db281c7541bf"} |
| 314 | POST | `/academy-youth-development/trials/:trialId/decision` | 200 |  |
| 315 | POST | `/academy-youth-development/trials/:trialId/approve` | 200 |  |
| 316 | POST | `/academy-youth-development/trials/:trialId/reject` | 200 |  |
| 317 | POST | `/academy-youth-development/trials/:trialId/convert` | 400 | {"error":"Only offered trials can be converted to players","code":"validation_error","requestId":"fceae5f1-95e6-4fed-a0ce-83cfab8d4ec3"} |

### ai-football-operations-intelligence

| # | Method | Path | Status | Detail |
|---|---|---|---|---|
| 324 | GET | `/ai-football-operations-intelligence/agents` | 200 |  |
| 325 | POST | `/ai-football-operations-intelligence/agents` | 201 |  |
| 326 | GET | `/ai-football-operations-intelligence/agents/:id` | 200 |  |
| 327 | PATCH | `/ai-football-operations-intelligence/agents/:id` | 200 |  |
| 331 | GET | `/ai-football-operations-intelligence/briefings` | 200 |  |
| 332 | POST | `/ai-football-operations-intelligence/briefings` | 201 |  |
| 333 | GET | `/ai-football-operations-intelligence/briefings/:id` | 200 |  |
| 334 | PATCH | `/ai-football-operations-intelligence/briefings/:id` | 200 |  |
| 338 | GET | `/ai-football-operations-intelligence/queries` | 200 |  |
| 339 | POST | `/ai-football-operations-intelligence/queries` | 201 |  |
| 340 | GET | `/ai-football-operations-intelligence/queries/:id` | 200 |  |
| 341 | PATCH | `/ai-football-operations-intelligence/queries/:id` | 200 |  |
| 345 | GET | `/ai-football-operations-intelligence/suggestions` | 200 |  |
| 346 | POST | `/ai-football-operations-intelligence/suggestions` | 201 |  |
| 347 | GET | `/ai-football-operations-intelligence/suggestions/:id` | 200 |  |
| 348 | PATCH | `/ai-football-operations-intelligence/suggestions/:id` | 200 |  |
| 349 | POST | `/ai-football-operations-intelligence/suggestions/:id/accept` | 200 |  |
| 350 | POST | `/ai-football-operations-intelligence/suggestions/:id/reject` | 422 | {"error":"Invalid suggestions status transition","code":"AIOPS_SUGGESTIONS_INVALID_TRANSITION","details":{"from":"rejected","to":"rejected"},"requestId":"77ab8db0-0c91-4e16-bb4a-798ae250eccf"} |

### ai-manager-automation

| # | Method | Path | Status | Detail |
|---|---|---|---|---|
| 357 | GET | `/ai-manager-automation/automation-rules` | 200 |  |
| 358 | POST | `/ai-manager-automation/automation-rules` | 201 |  |
| 359 | GET | `/ai-manager-automation/automation-rules/:id` | 200 |  |
| 360 | PATCH | `/ai-manager-automation/automation-rules/:id` | 200 |  |
| 361 | POST | `/ai-manager-automation/automation-rules/:id/approve` | 200 |  |
| 365 | GET | `/ai-manager-automation/proposed-actions` | 200 |  |
| 366 | POST | `/ai-manager-automation/proposed-actions` | 201 |  |
| 367 | GET | `/ai-manager-automation/proposed-actions/:id` | 200 |  |
| 368 | PATCH | `/ai-manager-automation/proposed-actions/:id` | 200 |  |
| 369 | POST | `/ai-manager-automation/proposed-actions/:id/approve` | 200 |  |
| 370 | POST | `/ai-manager-automation/proposed-actions/:id/reject` | 200 |  |
| 374 | GET | `/ai-manager-automation/workflow-runs` | 200 |  |
| 375 | POST | `/ai-manager-automation/workflow-runs` | 201 |  |
| 376 | GET | `/ai-manager-automation/workflow-runs/:id` | 200 |  |
| 377 | PATCH | `/ai-manager-automation/workflow-runs/:id` | 200 |  |

### change-impact-engine

| # | Method | Path | Status | Detail |
|---|---|---|---|---|
| 384 | GET | `/change-impact-engine/action-plans` | 200 |  |
| 385 | POST | `/change-impact-engine/action-plans` | 404 | {"error":"Impact assessment not found","code":"IMPACT_ASSESSMENT_NOT_FOUND","details":{"assessmentId":"a9c52118-0d06-4891-bead-80b39ee3247e"},"requestId":"ed09cfb1-a2e0-4a67-92ab-fbc8907ab07c"} |
| 386 | GET | `/change-impact-engine/action-plans/:id` | 404 | {"error":"Action plan not found","code":"IMPACT_ACTION_PLAN_NOT_FOUND","details":{"actionPlanId":"64536f6f-7a54-464d-8f4e-1f5253a03d04"},"requestId":"0fc2912d-7142-4b5a-9647-477e8fcc1b61"} |
| 387 | PATCH | `/change-impact-engine/action-plans/:id` | 404 | {"error":"Action plan not found","code":"IMPACT_ACTION_PLAN_NOT_FOUND","details":{"actionPlanId":"64536f6f-7a54-464d-8f4e-1f5253a03d04"},"requestId":"8cba7a0a-4eaa-4aa7-af28-ed406a8a94e2"} |
| 391 | GET | `/change-impact-engine/affected-modules` | 200 |  |
| 392 | POST | `/change-impact-engine/affected-modules` | 404 | {"error":"Impact assessment not found","code":"IMPACT_ASSESSMENT_NOT_FOUND","details":{"assessmentId":"a9c52118-0d06-4891-bead-80b39ee3247e"},"requestId":"99a973cf-8f45-4b79-9ff2-248880590842"} |
| 393 | GET | `/change-impact-engine/affected-modules/:id` | 404 | {"error":"Affected module record not found","code":"IMPACT_AFFECTED_MODULE_NOT_FOUND","details":{"moduleId":"64536f6f-7a54-464d-8f4e-1f5253a03d04"},"requestId":"3a81b556-a0d6-4290-a0bd-ba53a66d5b3d"} |
| 394 | PATCH | `/change-impact-engine/affected-modules/:id` | 404 | {"error":"Affected module record not found","code":"IMPACT_AFFECTED_MODULE_NOT_FOUND","details":{"moduleId":"64536f6f-7a54-464d-8f4e-1f5253a03d04"},"requestId":"98035c32-25ad-48ae-be0a-392a1b5b7cbb"} |
| 398 | GET | `/change-impact-engine/change-events` | 200 |  |
| 399 | POST | `/change-impact-engine/change-events` | 201 |  |
| 400 | GET | `/change-impact-engine/change-events/:id` | 200 |  |
| 401 | PATCH | `/change-impact-engine/change-events/:id` | 200 |  |
| 405 | GET | `/change-impact-engine/impact-assessments` | 200 |  |
| 406 | POST | `/change-impact-engine/impact-assessments` | 201 |  |
| 407 | GET | `/change-impact-engine/impact-assessments/:id` | 200 |  |
| 408 | PATCH | `/change-impact-engine/impact-assessments/:id` | 200 |  |
| 412 | GET | `/change-impact-engine/rules` | 200 |  |
| 413 | POST | `/change-impact-engine/rules` | 201 |  |
| 414 | GET | `/change-impact-engine/rules/:id` | 200 |  |
| 415 | PATCH | `/change-impact-engine/rules/:id` | 200 |  |
| 416 | POST | `/change-impact-engine/rules/:id/approve` | 200 |  |
| 417 | POST | `/change-impact-engine/rules/:id/reject` | 200 |  |
| 421 | GET | `/change-impact-engine/workflow-runs` | 200 |  |
| 422 | POST | `/change-impact-engine/workflow-runs` | 404 | {"error":"Workflow template not found","code":"IMPACT_WORKFLOW_TEMPLATE_NOT_FOUND","details":{"templateId":"64536f6f-7a54-464d-8f4e-1f5253a03d04"},"requestId":"e4b8e33f-f401-4579-9342-abc197e86917"} |
| 423 | GET | `/change-impact-engine/workflow-runs/:id` | 404 | {"error":"Workflow run not found","code":"IMPACT_WORKFLOW_RUN_NOT_FOUND","details":{"runId":"7469fd50-cb8b-4268-bb84-54482e8d8821"},"requestId":"697c2b2d-8bef-4c3c-b6c4-7155cd26412f"} |
| 424 | PATCH | `/change-impact-engine/workflow-runs/:id` | 404 | {"error":"Workflow run not found","code":"IMPACT_WORKFLOW_RUN_NOT_FOUND","details":{"runId":"7469fd50-cb8b-4268-bb84-54482e8d8821"},"requestId":"ca7c1b07-ebb2-408f-9880-2ff24b17ccd0"} |
| 428 | GET | `/change-impact-engine/workflow-templates` | 200 |  |
| 429 | POST | `/change-impact-engine/workflow-templates` | 201 |  |
| 430 | GET | `/change-impact-engine/workflow-templates/:id` | 200 |  |
| 431 | PATCH | `/change-impact-engine/workflow-templates/:id` | 200 |  |

### club-command-centre

| # | Method | Path | Status | Detail |
|---|---|---|---|---|
| 438 | GET | `/club-command-centre/briefings` | 200 |  |
| 439 | POST | `/club-command-centre/briefings` | 201 |  |
| 440 | GET | `/club-command-centre/briefings/:id` | 200 |  |
| 441 | PATCH | `/club-command-centre/briefings/:id` | 200 |  |
| 445 | GET | `/club-command-centre/calendar-events` | 200 |  |
| 446 | POST | `/club-command-centre/calendar-events` | 201 |  |
| 447 | GET | `/club-command-centre/calendar-events/:id` | 200 |  |
| 448 | PATCH | `/club-command-centre/calendar-events/:id` | 200 |  |
| 452 | GET | `/club-command-centre/kpis` | 200 |  |
| 453 | POST | `/club-command-centre/kpis` | 201 |  |
| 454 | GET | `/club-command-centre/kpis/:id` | 200 |  |
| 455 | PATCH | `/club-command-centre/kpis/:id` | 200 |  |
| 459 | GET | `/club-command-centre/notifications` | 200 |  |
| 460 | POST | `/club-command-centre/notifications` | 201 |  |
| 461 | GET | `/club-command-centre/notifications/:id` | 200 |  |
| 462 | PATCH | `/club-command-centre/notifications/:id` | 200 |  |
| 466 | GET | `/club-command-centre/reports` | 200 |  |
| 467 | POST | `/club-command-centre/reports` | 201 |  |
| 468 | GET | `/club-command-centre/reports/:id` | 200 |  |
| 469 | PATCH | `/club-command-centre/reports/:id` | 200 |  |
| 473 | GET | `/club-command-centre/widgets` | 200 |  |
| 474 | POST | `/club-command-centre/widgets` | 201 |  |
| 475 | GET | `/club-command-centre/widgets/:id` | 200 |  |
| 476 | PATCH | `/club-command-centre/widgets/:id` | 200 |  |

### club-ethics-conduct-compliance

| # | Method | Path | Status | Detail |
|---|---|---|---|---|
| 483 | GET | `/club-ethics-conduct-compliance/acknowledgements` | 200 |  |
| 484 | POST | `/club-ethics-conduct-compliance/acknowledgements` | 201 |  |
| 485 | GET | `/club-ethics-conduct-compliance/acknowledgements/:id` | 200 |  |
| 486 | PATCH | `/club-ethics-conduct-compliance/acknowledgements/:id` | 200 |  |
| 490 | GET | `/club-ethics-conduct-compliance/audit-actions` | 200 |  |
| 491 | POST | `/club-ethics-conduct-compliance/audit-actions` | 201 |  |
| 492 | GET | `/club-ethics-conduct-compliance/audit-actions/:id` | 200 |  |
| 493 | PATCH | `/club-ethics-conduct-compliance/audit-actions/:id` | 200 |  |
| 497 | GET | `/club-ethics-conduct-compliance/audits` | 200 |  |
| 498 | POST | `/club-ethics-conduct-compliance/audits` | 201 |  |
| 499 | GET | `/club-ethics-conduct-compliance/audits/:id` | 404 | {"error":"Audits not found","code":"ETHICS_AUDITS_NOT_FOUND","details":{"auditsId":"5c47db22-41a6-4fd3-8eb5-7cba09f9097d"},"requestId":"401f4735-7e58-4558-9bb9-d70f2b02f556"} |
| 500 | PATCH | `/club-ethics-conduct-compliance/audits/:id` | 404 | {"error":"Audits not found","code":"ETHICS_AUDITS_NOT_FOUND","details":{"auditsId":"5c47db22-41a6-4fd3-8eb5-7cba09f9097d"},"requestId":"e490af65-f2c5-4bec-a45a-201bd228333a"} |
| 504 | GET | `/club-ethics-conduct-compliance/declarations` | 200 |  |
| 505 | POST | `/club-ethics-conduct-compliance/declarations` | 201 |  |
| 506 | GET | `/club-ethics-conduct-compliance/declarations/:id` | 200 |  |
| 507 | PATCH | `/club-ethics-conduct-compliance/declarations/:id` | 200 |  |
| 511 | GET | `/club-ethics-conduct-compliance/gifts-hospitality` | 200 |  |
| 512 | POST | `/club-ethics-conduct-compliance/gifts-hospitality` | 201 |  |
| 513 | GET | `/club-ethics-conduct-compliance/gifts-hospitality/:id` | 200 |  |
| 514 | PATCH | `/club-ethics-conduct-compliance/gifts-hospitality/:id` | 200 |  |
| 515 | POST | `/club-ethics-conduct-compliance/gifts-hospitality/:id/approve` | 200 |  |
| 516 | POST | `/club-ethics-conduct-compliance/gifts-hospitality/:id/reject` | 200 |  |
| 520 | GET | `/club-ethics-conduct-compliance/integrity-reports` | 200 |  |
| 521 | POST | `/club-ethics-conduct-compliance/integrity-reports` | 201 |  |
| 522 | GET | `/club-ethics-conduct-compliance/integrity-reports/:id` | 200 |  |
| 523 | PATCH | `/club-ethics-conduct-compliance/integrity-reports/:id` | 200 |  |
| 527 | GET | `/club-ethics-conduct-compliance/investigations` | 200 |  |
| 528 | POST | `/club-ethics-conduct-compliance/investigations` | 201 |  |
| 529 | GET | `/club-ethics-conduct-compliance/investigations/:id` | 200 |  |
| 530 | PATCH | `/club-ethics-conduct-compliance/investigations/:id` | 200 |  |
| 534 | GET | `/club-ethics-conduct-compliance/policies` | 200 |  |
| 535 | POST | `/club-ethics-conduct-compliance/policies` | 201 |  |
| 536 | GET | `/club-ethics-conduct-compliance/policies/:id` | 200 |  |
| 537 | PATCH | `/club-ethics-conduct-compliance/policies/:id` | 200 |  |
| 538 | POST | `/club-ethics-conduct-compliance/policies/:id/approve` | 200 |  |
| 539 | POST | `/club-ethics-conduct-compliance/policies/:id/reject` | 422 | {"error":"Invalid policies status transition","code":"ETHICS_POLICIES_INVALID_TRANSITION","details":{"from":"active","to":"active"},"requestId":"5eab2548-39dd-4b6f-a028-bf295b8cd9d0"} |
| 543 | GET | `/club-ethics-conduct-compliance/safeguarding-cases` | 200 |  |
| 544 | POST | `/club-ethics-conduct-compliance/safeguarding-cases` | 201 |  |
| 545 | GET | `/club-ethics-conduct-compliance/safeguarding-cases/:id` | 200 |  |
| 546 | PATCH | `/club-ethics-conduct-compliance/safeguarding-cases/:id` | 200 |  |
| 550 | GET | `/club-ethics-conduct-compliance/training-completions` | 200 |  |
| 551 | POST | `/club-ethics-conduct-compliance/training-completions` | 201 |  |
| 552 | GET | `/club-ethics-conduct-compliance/training-completions/:id` | 200 |  |
| 553 | PATCH | `/club-ethics-conduct-compliance/training-completions/:id` | 200 |  |
| 557 | GET | `/club-ethics-conduct-compliance/training-courses` | 200 |  |
| 558 | POST | `/club-ethics-conduct-compliance/training-courses` | 201 |  |
| 559 | GET | `/club-ethics-conduct-compliance/training-courses/:id` | 404 | {"error":"TrainingCourses not found","code":"ETHICS_TRAINING_COURSES_NOT_FOUND","details":{"training_coursesId":"44d2073b-af2f-4e9f-bdc3-6ef744a46a6d"},"requestId":"9ae73a9b-4315-41d7-a0d7-3e1e3da902c2"} |
| 560 | PATCH | `/club-ethics-conduct-compliance/training-courses/:id` | 404 | {"error":"TrainingCourses not found","code":"ETHICS_TRAINING_COURSES_NOT_FOUND","details":{"training_coursesId":"44d2073b-af2f-4e9f-bdc3-6ef744a46a6d"},"requestId":"17eded8c-b3e4-4915-9bb0-da704cba6256"} |
| 564 | GET | `/club-ethics-conduct-compliance/whistleblowing-reports` | 200 |  |
| 565 | POST | `/club-ethics-conduct-compliance/whistleblowing-reports` | 201 |  |
| 566 | GET | `/club-ethics-conduct-compliance/whistleblowing-reports/:id` | 200 |  |
| 567 | PATCH | `/club-ethics-conduct-compliance/whistleblowing-reports/:id` | 200 |  |

### club-events-hospitality-community-engagement

| # | Method | Path | Status | Detail |
|---|---|---|---|---|
| 574 | GET | `/club-events-hospitality-community-engagement/appearances` | 200 |  |
| 575 | POST | `/club-events-hospitality-community-engagement/appearances` | 201 |  |
| 576 | GET | `/club-events-hospitality-community-engagement/appearances/:id` | 200 |  |
| 577 | PATCH | `/club-events-hospitality-community-engagement/appearances/:id` | 200 |  |
| 578 | POST | `/club-events-hospitality-community-engagement/appearances/:id/approve` | 200 |  |
| 579 | POST | `/club-events-hospitality-community-engagement/appearances/:id/reject` | 422 | {"error":"Invalid appearances status transition","code":"CEVENT_APPEARANCES_INVALID_TRANSITION","details":{"from":"completed","to":"completed"},"requestId":"51496c9a-0dda-40e8-8159-5fb6ea21d042"} |
| 583 | GET | `/club-events-hospitality-community-engagement/event-reports` | 200 |  |
| 584 | POST | `/club-events-hospitality-community-engagement/event-reports` | 201 |  |
| 585 | GET | `/club-events-hospitality-community-engagement/event-reports/:id` | 200 |  |
| 586 | PATCH | `/club-events-hospitality-community-engagement/event-reports/:id` | 200 |  |
| 590 | GET | `/club-events-hospitality-community-engagement/events` | 200 |  |
| 591 | POST | `/club-events-hospitality-community-engagement/events` | 201 |  |
| 592 | GET | `/club-events-hospitality-community-engagement/events/:id` | 404 | {"error":"Events not found","code":"CEVENT_EVENTS_NOT_FOUND","details":{"eventsId":"0a4956ff-79ec-4ed5-885e-557ba591256a"},"requestId":"74fe9b25-1da3-48b3-9ee1-2bee18d4ad6e"} |
| 593 | PATCH | `/club-events-hospitality-community-engagement/events/:id` | 404 | {"error":"Events not found","code":"CEVENT_EVENTS_NOT_FOUND","details":{"eventsId":"0a4956ff-79ec-4ed5-885e-557ba591256a"},"requestId":"b9a3db79-6d31-4e77-9ede-05162acfbb6d"} |
| 597 | GET | `/club-events-hospitality-community-engagement/expenditure` | 200 |  |
| 598 | POST | `/club-events-hospitality-community-engagement/expenditure` | 201 |  |
| 599 | GET | `/club-events-hospitality-community-engagement/expenditure/:id` | 200 |  |
| 600 | PATCH | `/club-events-hospitality-community-engagement/expenditure/:id` | 200 |  |
| 604 | GET | `/club-events-hospitality-community-engagement/guests` | 200 |  |
| 605 | POST | `/club-events-hospitality-community-engagement/guests` | 201 |  |
| 606 | GET | `/club-events-hospitality-community-engagement/guests/:id` | 200 |  |
| 607 | PATCH | `/club-events-hospitality-community-engagement/guests/:id` | 200 |  |
| 611 | GET | `/club-events-hospitality-community-engagement/hospitality-packages` | 200 |  |
| 612 | POST | `/club-events-hospitality-community-engagement/hospitality-packages` | 201 |  |
| 613 | GET | `/club-events-hospitality-community-engagement/hospitality-packages/:id` | 200 |  |
| 614 | PATCH | `/club-events-hospitality-community-engagement/hospitality-packages/:id` | 200 |  |
| 618 | GET | `/club-events-hospitality-community-engagement/partners` | 200 |  |
| 619 | POST | `/club-events-hospitality-community-engagement/partners` | 201 |  |
| 620 | GET | `/club-events-hospitality-community-engagement/partners/:id` | 200 |  |
| 621 | PATCH | `/club-events-hospitality-community-engagement/partners/:id` | 200 |  |
| 625 | GET | `/club-events-hospitality-community-engagement/registrations` | 200 |  |
| 626 | POST | `/club-events-hospitality-community-engagement/registrations` | 201 |  |
| 627 | GET | `/club-events-hospitality-community-engagement/registrations/:id` | 200 |  |
| 628 | PATCH | `/club-events-hospitality-community-engagement/registrations/:id` | 200 |  |

### club-knowledge-standard-operating-procedures

| # | Method | Path | Status | Detail |
|---|---|---|---|---|
| 635 | GET | `/club-knowledge-standard-operating-procedures/acknowledgements` | 200 |  |
| 636 | POST | `/club-knowledge-standard-operating-procedures/acknowledgements` | 201 |  |
| 637 | GET | `/club-knowledge-standard-operating-procedures/acknowledgements/:id` | 200 |  |
| 638 | PATCH | `/club-knowledge-standard-operating-procedures/acknowledgements/:id` | 200 |  |
| 642 | GET | `/club-knowledge-standard-operating-procedures/checklists` | 200 |  |
| 643 | POST | `/club-knowledge-standard-operating-procedures/checklists` | 201 |  |
| 644 | GET | `/club-knowledge-standard-operating-procedures/checklists/:id` | 200 |  |
| 645 | PATCH | `/club-knowledge-standard-operating-procedures/checklists/:id` | 200 |  |
| 649 | GET | `/club-knowledge-standard-operating-procedures/document-versions` | 200 |  |
| 650 | POST | `/club-knowledge-standard-operating-procedures/document-versions` | 201 |  |
| 651 | GET | `/club-knowledge-standard-operating-procedures/document-versions/:id` | 200 |  |
| 652 | PATCH | `/club-knowledge-standard-operating-procedures/document-versions/:id` | 200 |  |
| 656 | GET | `/club-knowledge-standard-operating-procedures/documents` | 200 |  |
| 657 | POST | `/club-knowledge-standard-operating-procedures/documents` | 201 |  |
| 658 | GET | `/club-knowledge-standard-operating-procedures/documents/:id` | 404 | {"error":"Documents not found","code":"SOP_DOCUMENTS_NOT_FOUND","details":{"documentsId":"46a019d8-ed60-4a83-9713-92e0329292ee"},"requestId":"b4838c6a-df95-4b7a-9b2a-1009a160eb12"} |
| 659 | PATCH | `/club-knowledge-standard-operating-procedures/documents/:id` | 404 | {"error":"Documents not found","code":"SOP_DOCUMENTS_NOT_FOUND","details":{"documentsId":"46a019d8-ed60-4a83-9713-92e0329292ee"},"requestId":"32c66b13-12d1-4fb3-a658-fe5627a34584"} |
| 660 | POST | `/club-knowledge-standard-operating-procedures/documents/:id/approve` | 404 | {"error":"Documents not found","code":"SOP_DOCUMENTS_NOT_FOUND","details":{"documentsId":"46a019d8-ed60-4a83-9713-92e0329292ee"},"requestId":"a31e6d68-9209-4127-af5c-83263f5c0cbb"} |
| 661 | POST | `/club-knowledge-standard-operating-procedures/documents/:id/reject` | 404 | {"error":"Documents not found","code":"SOP_DOCUMENTS_NOT_FOUND","details":{"documentsId":"46a019d8-ed60-4a83-9713-92e0329292ee"},"requestId":"f67e02db-868f-462d-b43d-7def8cbe8fd5"} |
| 665 | GET | `/club-knowledge-standard-operating-procedures/procedures` | 200 |  |
| 666 | POST | `/club-knowledge-standard-operating-procedures/procedures` | 201 |  |
| 667 | GET | `/club-knowledge-standard-operating-procedures/procedures/:id` | 200 |  |
| 668 | PATCH | `/club-knowledge-standard-operating-procedures/procedures/:id` | 200 |  |
| 669 | POST | `/club-knowledge-standard-operating-procedures/procedures/:id/approve` | 200 |  |
| 670 | POST | `/club-knowledge-standard-operating-procedures/procedures/:id/reject` | 422 | {"error":"Invalid procedures status transition","code":"SOP_PROCEDURES_INVALID_TRANSITION","details":{"from":"active","to":"active"},"requestId":"e385a68c-8eb7-47dd-b185-25fa9e3ae0e8"} |
| 674 | GET | `/club-knowledge-standard-operating-procedures/templates` | 200 |  |
| 675 | POST | `/club-knowledge-standard-operating-procedures/templates` | 201 |  |
| 676 | GET | `/club-knowledge-standard-operating-procedures/templates/:id` | 200 |  |
| 677 | PATCH | `/club-knowledge-standard-operating-procedures/templates/:id` | 200 |  |

### club-structure-hierarchy-governance

| # | Method | Path | Status | Detail |
|---|---|---|---|---|
| 684 | GET | `/club-structure-hierarchy-governance/board-reports` | 200 |  |
| 685 | POST | `/club-structure-hierarchy-governance/board-reports` | 201 |  |
| 686 | GET | `/club-structure-hierarchy-governance/board-reports/:id` | 200 |  |
| 687 | PATCH | `/club-structure-hierarchy-governance/board-reports/:id` | 200 |  |
| 691 | GET | `/club-structure-hierarchy-governance/decision-rights` | 200 |  |
| 692 | POST | `/club-structure-hierarchy-governance/decision-rights` | 201 |  |
| 693 | GET | `/club-structure-hierarchy-governance/decision-rights/:id` | 200 |  |
| 694 | PATCH | `/club-structure-hierarchy-governance/decision-rights/:id` | 200 |  |
| 698 | GET | `/club-structure-hierarchy-governance/delegations` | 200 |  |
| 699 | POST | `/club-structure-hierarchy-governance/delegations` | 201 |  |
| 700 | GET | `/club-structure-hierarchy-governance/delegations/:id` | 200 |  |
| 701 | PATCH | `/club-structure-hierarchy-governance/delegations/:id` | 200 |  |
| 702 | POST | `/club-structure-hierarchy-governance/delegations/:id/approve` | 422 | {"error":"Invalid delegations status transition","code":"GOV_DELEGATIONS_INVALID_TRANSITION","details":{"from":"active","to":"active"},"requestId":"c08b5948-b8b0-43db-b2c0-25a89c57bca4"} |
| 703 | POST | `/club-structure-hierarchy-governance/delegations/:id/reject` | 422 | {"error":"Invalid delegations status transition","code":"GOV_DELEGATIONS_INVALID_TRANSITION","details":{"from":"active","to":"active"},"requestId":"623bbf52-dc42-4fb2-8ed4-8e89b5f75f51"} |
| 707 | GET | `/club-structure-hierarchy-governance/governance-calendar` | 200 |  |
| 708 | POST | `/club-structure-hierarchy-governance/governance-calendar` | 201 |  |
| 709 | GET | `/club-structure-hierarchy-governance/governance-calendar/:id` | 200 |  |
| 710 | PATCH | `/club-structure-hierarchy-governance/governance-calendar/:id` | 200 |  |
| 714 | GET | `/club-structure-hierarchy-governance/org-changes` | 200 |  |
| 715 | POST | `/club-structure-hierarchy-governance/org-changes` | 201 |  |
| 716 | GET | `/club-structure-hierarchy-governance/org-changes/:id` | 200 |  |
| 717 | PATCH | `/club-structure-hierarchy-governance/org-changes/:id` | 200 |  |
| 721 | GET | `/club-structure-hierarchy-governance/organisation-units` | 200 |  |
| 722 | POST | `/club-structure-hierarchy-governance/organisation-units` | 201 |  |
| 723 | GET | `/club-structure-hierarchy-governance/organisation-units/:id` | 200 |  |
| 724 | PATCH | `/club-structure-hierarchy-governance/organisation-units/:id` | 200 |  |
| 728 | GET | `/club-structure-hierarchy-governance/policies` | 200 |  |
| 729 | POST | `/club-structure-hierarchy-governance/policies` | 201 |  |
| 730 | GET | `/club-structure-hierarchy-governance/policies/:id` | 200 |  |
| 731 | PATCH | `/club-structure-hierarchy-governance/policies/:id` | 200 |  |
| 732 | POST | `/club-structure-hierarchy-governance/policies/:id/approve` | 200 |  |
| 733 | POST | `/club-structure-hierarchy-governance/policies/:id/reject` | 422 | {"error":"Invalid policies status transition","code":"GOV_POLICIES_INVALID_TRANSITION","details":{"from":"active","to":"active"},"requestId":"dde571f2-fb97-46b2-84ef-d548ccc7dd26"} |
| 737 | GET | `/club-structure-hierarchy-governance/raci-assignments` | 200 |  |
| 738 | POST | `/club-structure-hierarchy-governance/raci-assignments` | 201 |  |
| 739 | GET | `/club-structure-hierarchy-governance/raci-assignments/:id` | 200 |  |
| 740 | PATCH | `/club-structure-hierarchy-governance/raci-assignments/:id` | 200 |  |
| 744 | GET | `/club-structure-hierarchy-governance/role-assignments` | 200 |  |
| 745 | POST | `/club-structure-hierarchy-governance/role-assignments` | 201 |  |
| 746 | GET | `/club-structure-hierarchy-governance/role-assignments/:id` | 200 |  |
| 747 | PATCH | `/club-structure-hierarchy-governance/role-assignments/:id` | 200 |  |
| 751 | GET | `/club-structure-hierarchy-governance/roles` | 200 |  |
| 752 | POST | `/club-structure-hierarchy-governance/roles` | 201 |  |
| 753 | GET | `/club-structure-hierarchy-governance/roles/:id` | 404 | {"error":"Roles not found","code":"GOV_ROLES_NOT_FOUND","details":{"rolesId":"d0aa4f2d-9ecf-45b8-a3d9-75a856428497"},"requestId":"193dd1a0-8b57-4817-960a-9e82fd35bf52"} |
| 754 | PATCH | `/club-structure-hierarchy-governance/roles/:id` | 404 | {"error":"Roles not found","code":"GOV_ROLES_NOT_FOUND","details":{"rolesId":"d0aa4f2d-9ecf-45b8-a3d9-75a856428497"},"requestId":"5bd1971e-a9dd-4383-81a2-f8946148a826"} |

### coaching-training-management

| # | Method | Path | Status | Detail |
|---|---|---|---|---|
| 761 | GET | `/coaching-training-management/attendance` | 200 |  |
| 762 | POST | `/coaching-training-management/attendance` | 404 | {"error":"Session for attendance record not found","code":"COACH_ATTENDANCE_SESSION_NOT_FOUND","details":{"sessionId":"a9c52118-0d06-4891-bead-80b39ee3247e"},"requestId":"f5214493-66ea-496b-afc5-7717972864c6"} |
| 763 | GET | `/coaching-training-management/attendance/:id` | 404 | {"error":"Attendance record not found","code":"COACH_ATTENDANCE_NOT_FOUND","details":{"attendanceId":"d5715480-b988-4d17-a20e-ade8ccda035e"},"requestId":"c2d799c4-cee5-4f91-88d1-c4f9492ba36c"} |
| 764 | PATCH | `/coaching-training-management/attendance/:id` | 404 | {"error":"Attendance record not found","code":"COACH_ATTENDANCE_NOT_FOUND","details":{"attendanceId":"d5715480-b988-4d17-a20e-ade8ccda035e"},"requestId":"c0b36b6f-8d75-4c90-be8a-34c60752c046"} |
| 768 | GET | `/coaching-training-management/coach-assignments` | 200 |  |
| 769 | POST | `/coaching-training-management/coach-assignments` | 404 | {"error":"Session for coach assignment not found","code":"COACH_ASSIGNMENT_SESSION_NOT_FOUND","details":{"sessionId":"a9c52118-0d06-4891-bead-80b39ee3247e"},"requestId":"e8080b7a-dfab-4b8f-95b1-591f437f12c2"} |
| 770 | GET | `/coaching-training-management/coach-assignments/:id` | 404 | {"error":"Coach assignment not found","code":"COACH_ASSIGNMENT_NOT_FOUND","details":{"assignmentId":"d5715480-b988-4d17-a20e-ade8ccda035e"},"requestId":"5cd505ef-02e3-47c9-963c-e6930e385f03"} |
| 771 | PATCH | `/coaching-training-management/coach-assignments/:id` | 404 | {"error":"Coach assignment not found","code":"COACH_ASSIGNMENT_NOT_FOUND","details":{"assignmentId":"d5715480-b988-4d17-a20e-ade8ccda035e"},"requestId":"845f3dc5-7bd2-49b8-9005-1a31b103dfa8"} |
| 775 | GET | `/coaching-training-management/development-objectives` | 200 |  |
| 776 | POST | `/coaching-training-management/development-objectives` | 201 |  |
| 777 | GET | `/coaching-training-management/development-objectives/:id` | 200 |  |
| 778 | PATCH | `/coaching-training-management/development-objectives/:id` | 200 |  |
| 782 | GET | `/coaching-training-management/drills` | 200 |  |
| 783 | POST | `/coaching-training-management/drills` | 201 |  |
| 784 | GET | `/coaching-training-management/drills/:id` | 200 |  |
| 785 | PATCH | `/coaching-training-management/drills/:id` | 200 |  |
| 789 | GET | `/coaching-training-management/session-plans` | 200 |  |
| 790 | POST | `/coaching-training-management/session-plans` | 404 | {"error":"Session for plan not found","code":"COACH_SESSION_PLAN_SESSION_NOT_FOUND","details":{"sessionId":"d5715480-b988-4d17-a20e-ade8ccda035e"},"requestId":"9a4bd6ad-024a-43e9-a318-d4e7b41ac43d"} |
| 791 | GET | `/coaching-training-management/session-plans/:id` | 404 | {"error":"Session plan not found","code":"COACH_SESSION_PLAN_NOT_FOUND","details":{"planId":"1f0756c6-38e6-45e1-8475-22e4c6b43cba"},"requestId":"a88e9352-e4fb-4c1d-9712-994789c60032"} |
| 792 | PATCH | `/coaching-training-management/session-plans/:id` | 404 | {"error":"Session plan not found","code":"COACH_SESSION_PLAN_NOT_FOUND","details":{"planId":"1f0756c6-38e6-45e1-8475-22e4c6b43cba"},"requestId":"3fc904eb-4987-43a4-bf5c-f0002f183230"} |
| 793 | POST | `/coaching-training-management/session-plans/:id/approve` | 404 | {"error":"Session plan not found","code":"COACH_SESSION_PLAN_NOT_FOUND","details":{"planId":"1f0756c6-38e6-45e1-8475-22e4c6b43cba"},"requestId":"90c3da38-2f4b-45bb-a00d-fbadd2d57d20"} |
| 794 | POST | `/coaching-training-management/session-plans/:id/reject` | 404 | {"error":"Session plan not found","code":"COACH_SESSION_PLAN_NOT_FOUND","details":{"planId":"1f0756c6-38e6-45e1-8475-22e4c6b43cba"},"requestId":"91d18f50-98b3-4d8c-a717-3450619ba20f"} |
| 798 | GET | `/coaching-training-management/sessions` | 200 |  |
| 799 | POST | `/coaching-training-management/sessions` | 201 |  |
| 800 | GET | `/coaching-training-management/sessions/:id` | 200 |  |
| 801 | PATCH | `/coaching-training-management/sessions/:id` | 200 |  |
| 805 | GET | `/coaching-training-management/training-groups` | 200 |  |
| 806 | POST | `/coaching-training-management/training-groups` | 201 |  |
| 807 | GET | `/coaching-training-management/training-groups/:id` | 200 |  |
| 808 | PATCH | `/coaching-training-management/training-groups/:id` | 200 |  |
| 812 | GET | `/coaching-training-management/training-programmes` | 200 |  |
| 813 | POST | `/coaching-training-management/training-programmes` | 201 |  |
| 814 | GET | `/coaching-training-management/training-programmes/:id` | 404 | {"error":"Training programme not found","code":"COACH_TRAINING_PROGRAMME_NOT_FOUND","details":{"programmeId":"ba148827-34a6-4282-9550-04132d7760ad"},"requestId":"bbbab752-968a-4d42-bbeb-a70b9cb0a21d"} |
| 815 | PATCH | `/coaching-training-management/training-programmes/:id` | 404 | {"error":"Training programme not found","code":"COACH_TRAINING_PROGRAMME_NOT_FOUND","details":{"programmeId":"ba148827-34a6-4282-9550-04132d7760ad"},"requestId":"39042c24-a91d-44ef-8dcd-cfa44830d03c"} |

### communication-internal-collaboration

| # | Method | Path | Status | Detail |
|---|---|---|---|---|
| 822 | GET | `/communication-internal-collaboration/acknowledgements` | 200 |  |
| 823 | POST | `/communication-internal-collaboration/acknowledgements` | 201 |  |
| 824 | GET | `/communication-internal-collaboration/acknowledgements/:id` | 200 |  |
| 825 | PATCH | `/communication-internal-collaboration/acknowledgements/:id` | 200 |  |
| 826 | POST | `/communication-internal-collaboration/acknowledgements/:id/acknowledge` | 200 |  |
| 830 | GET | `/communication-internal-collaboration/action-items` | 200 |  |
| 831 | POST | `/communication-internal-collaboration/action-items` | 201 |  |
| 832 | GET | `/communication-internal-collaboration/action-items/:id` | 200 |  |
| 833 | PATCH | `/communication-internal-collaboration/action-items/:id` | 200 |  |
| 834 | POST | `/communication-internal-collaboration/action-items/:id/complete` | 200 |  |
| 838 | GET | `/communication-internal-collaboration/announcements` | 200 |  |
| 839 | POST | `/communication-internal-collaboration/announcements` | 201 |  |
| 840 | GET | `/communication-internal-collaboration/announcements/:id` | 200 |  |
| 841 | PATCH | `/communication-internal-collaboration/announcements/:id` | 200 |  |
| 842 | POST | `/communication-internal-collaboration/announcements/:id/approve` | 200 |  |
| 843 | POST | `/communication-internal-collaboration/announcements/:id/publish` | 200 |  |
| 847 | GET | `/communication-internal-collaboration/escalations` | 200 |  |
| 848 | POST | `/communication-internal-collaboration/escalations` | 201 |  |
| 849 | GET | `/communication-internal-collaboration/escalations/:id` | 200 |  |
| 850 | PATCH | `/communication-internal-collaboration/escalations/:id` | 200 |  |
| 851 | POST | `/communication-internal-collaboration/escalations/:id/resolve` | 200 |  |
| 855 | GET | `/communication-internal-collaboration/meetings` | 200 |  |
| 856 | POST | `/communication-internal-collaboration/meetings` | 201 |  |
| 857 | GET | `/communication-internal-collaboration/meetings/:id` | 200 |  |
| 858 | PATCH | `/communication-internal-collaboration/meetings/:id` | 200 |  |
| 862 | GET | `/communication-internal-collaboration/message-threads` | 200 |  |
| 863 | POST | `/communication-internal-collaboration/message-threads` | 201 |  |
| 864 | GET | `/communication-internal-collaboration/message-threads/:id` | 200 |  |
| 865 | PATCH | `/communication-internal-collaboration/message-threads/:id` | 200 |  |
| 869 | GET | `/communication-internal-collaboration/shared-documents` | 200 |  |
| 870 | POST | `/communication-internal-collaboration/shared-documents` | 201 |  |
| 871 | GET | `/communication-internal-collaboration/shared-documents/:id` | 200 |  |
| 872 | PATCH | `/communication-internal-collaboration/shared-documents/:id` | 200 |  |

### contracts-transfers-registration

| # | Method | Path | Status | Detail |
|---|---|---|---|---|
| 879 | GET | `/contracts-transfers-registration/agents` | 200 |  |
| 880 | POST | `/contracts-transfers-registration/agents` | 201 |  |
| 881 | GET | `/contracts-transfers-registration/agents/:id` | 200 |  |
| 882 | PATCH | `/contracts-transfers-registration/agents/:id` | 200 |  |
| 886 | GET | `/contracts-transfers-registration/contracts` | 200 |  |
| 887 | POST | `/contracts-transfers-registration/contracts` | 201 |  |
| 888 | GET | `/contracts-transfers-registration/contracts/:id` | 200 |  |
| 889 | PATCH | `/contracts-transfers-registration/contracts/:id` | 200 |  |
| 890 | POST | `/contracts-transfers-registration/contracts/:id/approve` | 200 |  |
| 894 | GET | `/contracts-transfers-registration/loans` | 200 |  |
| 895 | POST | `/contracts-transfers-registration/loans` | 201 |  |
| 896 | GET | `/contracts-transfers-registration/loans/:id` | 200 |  |
| 897 | PATCH | `/contracts-transfers-registration/loans/:id` | 200 |  |
| 901 | GET | `/contracts-transfers-registration/obligations` | 200 |  |
| 902 | POST | `/contracts-transfers-registration/obligations` | 201 |  |
| 903 | GET | `/contracts-transfers-registration/obligations/:id` | 200 |  |
| 904 | PATCH | `/contracts-transfers-registration/obligations/:id` | 200 |  |
| 908 | GET | `/contracts-transfers-registration/registrations` | 200 |  |
| 909 | POST | `/contracts-transfers-registration/registrations` | 201 |  |
| 910 | GET | `/contracts-transfers-registration/registrations/:id` | 200 |  |
| 911 | PATCH | `/contracts-transfers-registration/registrations/:id` | 200 |  |
| 912 | POST | `/contracts-transfers-registration/registrations/:id/submit` | 200 |  |
| 916 | GET | `/contracts-transfers-registration/renewals` | 200 |  |
| 917 | POST | `/contracts-transfers-registration/renewals` | 201 |  |
| 918 | GET | `/contracts-transfers-registration/renewals/:id` | 200 |  |
| 919 | PATCH | `/contracts-transfers-registration/renewals/:id` | 200 |  |
| 923 | GET | `/contracts-transfers-registration/transfer-windows` | 200 |  |
| 924 | POST | `/contracts-transfers-registration/transfer-windows` | 201 |  |
| 925 | GET | `/contracts-transfers-registration/transfer-windows/:id` | 200 |  |
| 926 | PATCH | `/contracts-transfers-registration/transfer-windows/:id` | 200 |  |
| 930 | GET | `/contracts-transfers-registration/transfers` | 200 |  |
| 931 | POST | `/contracts-transfers-registration/transfers` | 201 |  |
| 932 | GET | `/contracts-transfers-registration/transfers/:id` | 404 | {"error":"Transfer not found","code":"CTR_TRANSFER_NOT_FOUND","details":{"transferId":"830c997b-1b18-4b86-850e-9e9b0b9b5203"},"requestId":"acf6c221-46e4-4e57-a535-3db0080a2fec"} |
| 933 | PATCH | `/contracts-transfers-registration/transfers/:id` | 404 | {"error":"Transfer not found","code":"CTR_TRANSFER_NOT_FOUND","details":{"transferId":"830c997b-1b18-4b86-850e-9e9b0b9b5203"},"requestId":"feeb852d-9461-46b4-8550-66fe7a90e532"} |
| 934 | POST | `/contracts-transfers-registration/transfers/:id/approve` | 404 | {"error":"Transfer not found","code":"CTR_TRANSFER_NOT_FOUND","details":{"transferId":"830c997b-1b18-4b86-850e-9e9b0b9b5203"},"requestId":"c6d29cf9-5724-4903-b8b7-c283597c2c92"} |
| 938 | GET | `/contracts-transfers-registration/work-permits` | 200 |  |
| 939 | POST | `/contracts-transfers-registration/work-permits` | 201 |  |
| 940 | GET | `/contracts-transfers-registration/work-permits/:id` | 200 |  |
| 941 | PATCH | `/contracts-transfers-registration/work-permits/:id` | 200 |  |

### cross-department-dependency-engine

| # | Method | Path | Status | Detail |
|---|---|---|---|---|
| 948 | GET | `/cross-department-dependency-engine/dependencies` | 200 |  |
| 949 | POST | `/cross-department-dependency-engine/dependencies` | 201 |  |
| 950 | GET | `/cross-department-dependency-engine/dependencies/:id` | 200 |  |
| 951 | PATCH | `/cross-department-dependency-engine/dependencies/:id` | 200 |  |
| 952 | POST | `/cross-department-dependency-engine/dependencies/:id/resolve` | 200 |  |
| 956 | GET | `/cross-department-dependency-engine/dependency-rules` | 200 |  |
| 957 | POST | `/cross-department-dependency-engine/dependency-rules` | 201 |  |
| 958 | GET | `/cross-department-dependency-engine/dependency-rules/:id` | 404 | {"error":"Dependency rule not found","code":"DEPENDENCY_ENGINE_DEPENDENCY_RULE_NOT_FOUND","details":{"ruleId":"2b44daa0-ea8d-4af6-ae47-e404bc6d2f13"},"requestId":"2d5f072d-8dff-4053-acc9-e4181d6dd1e5"} |
| 959 | PATCH | `/cross-department-dependency-engine/dependency-rules/:id` | 404 | {"error":"Dependency rule not found","code":"DEPENDENCY_ENGINE_DEPENDENCY_RULE_NOT_FOUND","details":{"ruleId":"2b44daa0-ea8d-4af6-ae47-e404bc6d2f13"},"requestId":"b29e8745-1b2e-4c55-a4fe-a3e607f1463a"} |
| 963 | GET | `/cross-department-dependency-engine/event-types` | 200 |  |
| 964 | POST | `/cross-department-dependency-engine/event-types` | 201 |  |
| 965 | GET | `/cross-department-dependency-engine/event-types/:id` | 200 |  |
| 966 | PATCH | `/cross-department-dependency-engine/event-types/:id` | 200 |  |
| 970 | GET | `/cross-department-dependency-engine/occurrences` | 200 |  |
| 971 | POST | `/cross-department-dependency-engine/occurrences` | 201 |  |
| 972 | GET | `/cross-department-dependency-engine/occurrences/:id` | 200 |  |
| 973 | PATCH | `/cross-department-dependency-engine/occurrences/:id` | 200 |  |

### department-management

| # | Method | Path | Status | Detail |
|---|---|---|---|---|
| 980 | GET | `/department-management/cross-department-requests` | 200 |  |
| 981 | POST | `/department-management/cross-department-requests` | 400 | {"error":"Source and target departments must differ","code":"DEPT_CROSS_DEPARTMENT_REQUEST_SAME_DEPARTMENT","requestId":"f5c2c841-c6b2-4bad-a606-50e465994fef"} |
| 982 | GET | `/department-management/cross-department-requests/:id` | 404 | {"error":"Cross-department request not found","code":"DEPT_CROSS_DEPARTMENT_REQUEST_NOT_FOUND","details":{"requestId":"5bd495f1-cf46-4305-b97e-b1cc88733116"},"requestId":"e18138d0-ad6d-4e3c-a778-943d702e8043"} |
| 983 | PATCH | `/department-management/cross-department-requests/:id` | 404 | {"error":"Cross-department request not found","code":"DEPT_CROSS_DEPARTMENT_REQUEST_NOT_FOUND","details":{"requestId":"5bd495f1-cf46-4305-b97e-b1cc88733116"},"requestId":"7a913ab7-ae08-4894-98ad-582af2858d3b"} |
| 987 | GET | `/department-management/departments` | 200 |  |
| 988 | POST | `/department-management/departments` | 400 | {"error":"Department code already exists: DEMO CODE","code":"DEPT_VALIDATION_ERROR","details":{"code":"DEMO CODE"},"requestId":"412683b3-c442-4b5d-a7a5-392267ec02bb"} |
| 989 | GET | `/department-management/departments/:id` | 200 |  |
| 990 | PATCH | `/department-management/departments/:id` | 200 |  |
| 994 | GET | `/department-management/members` | 200 |  |
| 995 | POST | `/department-management/members` | 409 | {"error":"Person is already an active member of this department","code":"DEPT_MEMBER_ALREADY_EXISTS","details":{"departmentId":"5bd495f1-cf46-4305-b97e-b1cc88733116","personId":"5bd495f1-cf46-4305-b97e-b1cc88733116"},"re |
| 996 | GET | `/department-management/members/:id` | 200 |  |
| 997 | PATCH | `/department-management/members/:id` | 200 |  |
| 1001 | GET | `/department-management/objectives` | 200 |  |
| 1002 | POST | `/department-management/objectives` | 201 |  |
| 1003 | GET | `/department-management/objectives/:id` | 200 |  |
| 1004 | PATCH | `/department-management/objectives/:id` | 200 |  |
| 1008 | GET | `/department-management/responsibilities` | 200 |  |
| 1009 | POST | `/department-management/responsibilities` | 201 |  |
| 1010 | GET | `/department-management/responsibilities/:id` | 200 |  |
| 1011 | PATCH | `/department-management/responsibilities/:id` | 400 | {"error":"No fields to update","code":"DEPT_VALIDATION_ERROR","requestId":"826cf4c1-eef1-434d-a086-3a8f4e737694"} |

### facilities-infrastructure-maintenance

| # | Method | Path | Status | Detail |
|---|---|---|---|---|
| 1018 | GET | `/facilities-infrastructure-maintenance/assets` | 200 |  |
| 1019 | POST | `/facilities-infrastructure-maintenance/assets` | 201 |  |
| 1020 | GET | `/facilities-infrastructure-maintenance/assets/:id` | 200 |  |
| 1021 | PATCH | `/facilities-infrastructure-maintenance/assets/:id` | 200 |  |
| 1025 | GET | `/facilities-infrastructure-maintenance/bookings` | 200 |  |
| 1026 | POST | `/facilities-infrastructure-maintenance/bookings` | 201 |  |
| 1027 | GET | `/facilities-infrastructure-maintenance/bookings/:id` | 200 |  |
| 1028 | PATCH | `/facilities-infrastructure-maintenance/bookings/:id` | 200 |  |
| 1029 | POST | `/facilities-infrastructure-maintenance/bookings/:id/approve` | 200 |  |
| 1030 | POST | `/facilities-infrastructure-maintenance/bookings/:id/reject` | 422 | {"error":"Invalid bookings status transition","code":"FAC_BOOKINGS_INVALID_TRANSITION","details":{"from":"cancelled","to":"cancelled"},"requestId":"8bdee5f5-84fe-4cc4-8d29-5e6e0f1a0cbb"} |
| 1034 | GET | `/facilities-infrastructure-maintenance/cleaning-schedules` | 200 |  |
| 1035 | POST | `/facilities-infrastructure-maintenance/cleaning-schedules` | 201 |  |
| 1036 | GET | `/facilities-infrastructure-maintenance/cleaning-schedules/:id` | 200 |  |
| 1037 | PATCH | `/facilities-infrastructure-maintenance/cleaning-schedules/:id` | 200 |  |
| 1041 | GET | `/facilities-infrastructure-maintenance/contractors` | 200 |  |
| 1042 | POST | `/facilities-infrastructure-maintenance/contractors` | 201 |  |
| 1043 | GET | `/facilities-infrastructure-maintenance/contractors/:id` | 200 |  |
| 1044 | PATCH | `/facilities-infrastructure-maintenance/contractors/:id` | 200 |  |
| 1048 | GET | `/facilities-infrastructure-maintenance/facilities` | 200 |  |
| 1049 | POST | `/facilities-infrastructure-maintenance/facilities` | 201 |  |
| 1050 | GET | `/facilities-infrastructure-maintenance/facilities/:id` | 200 |  |
| 1051 | PATCH | `/facilities-infrastructure-maintenance/facilities/:id` | 200 |  |
| 1055 | GET | `/facilities-infrastructure-maintenance/incidents` | 200 |  |
| 1056 | POST | `/facilities-infrastructure-maintenance/incidents` | 201 |  |
| 1057 | GET | `/facilities-infrastructure-maintenance/incidents/:id` | 200 |  |
| 1058 | PATCH | `/facilities-infrastructure-maintenance/incidents/:id` | 200 |  |
| 1062 | GET | `/facilities-infrastructure-maintenance/inspections` | 200 |  |
| 1063 | POST | `/facilities-infrastructure-maintenance/inspections` | 201 |  |
| 1064 | GET | `/facilities-infrastructure-maintenance/inspections/:id` | 200 |  |
| 1065 | PATCH | `/facilities-infrastructure-maintenance/inspections/:id` | 200 |  |
| 1069 | GET | `/facilities-infrastructure-maintenance/maintenance-schedules` | 200 |  |
| 1070 | POST | `/facilities-infrastructure-maintenance/maintenance-schedules` | 201 |  |
| 1071 | GET | `/facilities-infrastructure-maintenance/maintenance-schedules/:id` | 200 |  |
| 1072 | PATCH | `/facilities-infrastructure-maintenance/maintenance-schedules/:id` | 200 |  |
| 1076 | GET | `/facilities-infrastructure-maintenance/repair-requests` | 200 |  |
| 1077 | POST | `/facilities-infrastructure-maintenance/repair-requests` | 201 |  |
| 1078 | GET | `/facilities-infrastructure-maintenance/repair-requests/:id` | 200 |  |
| 1079 | PATCH | `/facilities-infrastructure-maintenance/repair-requests/:id` | 200 |  |
| 1083 | GET | `/facilities-infrastructure-maintenance/vehicles` | 200 |  |
| 1084 | POST | `/facilities-infrastructure-maintenance/vehicles` | 201 |  |
| 1085 | GET | `/facilities-infrastructure-maintenance/vehicles/:id` | 200 |  |
| 1086 | PATCH | `/facilities-infrastructure-maintenance/vehicles/:id` | 200 |  |

### finance-budgets-club-expenditure

| # | Method | Path | Status | Detail |
|---|---|---|---|---|
| 1093 | GET | `/finance-budgets-club-expenditure/budget-lines` | 200 |  |
| 1094 | POST | `/finance-budgets-club-expenditure/budget-lines` | 201 |  |
| 1095 | GET | `/finance-budgets-club-expenditure/budget-lines/:id` | 200 |  |
| 1096 | PATCH | `/finance-budgets-club-expenditure/budget-lines/:id` | 200 |  |
| 1100 | GET | `/finance-budgets-club-expenditure/budgets` | 200 |  |
| 1101 | POST | `/finance-budgets-club-expenditure/budgets` | 201 |  |
| 1102 | GET | `/finance-budgets-club-expenditure/budgets/:id` | 404 | {"error":"Budgets not found","code":"FIN_BUDGETS_NOT_FOUND","details":{"budgetsId":"9760b0e5-b05d-422b-897c-d5e500283e4c"},"requestId":"f7b8de7a-61dd-48cd-b8fa-6c4eede9e124"} |
| 1103 | PATCH | `/finance-budgets-club-expenditure/budgets/:id` | 404 | {"error":"Budgets not found","code":"FIN_BUDGETS_NOT_FOUND","details":{"budgetsId":"9760b0e5-b05d-422b-897c-d5e500283e4c"},"requestId":"d6deaec8-1b94-4414-a438-07568cc8a692"} |
| 1104 | POST | `/finance-budgets-club-expenditure/budgets/:id/approve` | 404 | {"error":"Budgets not found","code":"FIN_BUDGETS_NOT_FOUND","details":{"budgetsId":"9760b0e5-b05d-422b-897c-d5e500283e4c"},"requestId":"0c93d480-4c1a-4534-9a90-fa14c3c7090f"} |
| 1105 | POST | `/finance-budgets-club-expenditure/budgets/:id/reject` | 404 | {"error":"Budgets not found","code":"FIN_BUDGETS_NOT_FOUND","details":{"budgetsId":"9760b0e5-b05d-422b-897c-d5e500283e4c"},"requestId":"46a6f6c6-5e90-402e-ba9c-813d3095c47a"} |
| 1109 | GET | `/finance-budgets-club-expenditure/expenditures` | 200 |  |
| 1110 | POST | `/finance-budgets-club-expenditure/expenditures` | 201 |  |
| 1111 | GET | `/finance-budgets-club-expenditure/expenditures/:id` | 200 |  |
| 1112 | PATCH | `/finance-budgets-club-expenditure/expenditures/:id` | 200 |  |
| 1116 | GET | `/finance-budgets-club-expenditure/expense-reports` | 200 |  |
| 1117 | POST | `/finance-budgets-club-expenditure/expense-reports` | 201 |  |
| 1118 | GET | `/finance-budgets-club-expenditure/expense-reports/:id` | 404 | {"error":"ExpenseReports not found","code":"FIN_EXPENSE_REPORTS_NOT_FOUND","details":{"expense_reportsId":"e2ab2ab7-fc42-4285-a2e6-9b96c6cc2e19"},"requestId":"2d8b6c93-f368-4bf3-af03-504d8d398c3a"} |
| 1119 | PATCH | `/finance-budgets-club-expenditure/expense-reports/:id` | 404 | {"error":"ExpenseReports not found","code":"FIN_EXPENSE_REPORTS_NOT_FOUND","details":{"expense_reportsId":"e2ab2ab7-fc42-4285-a2e6-9b96c6cc2e19"},"requestId":"1470e666-5887-4251-929b-bb8669f5084e"} |
| 1120 | POST | `/finance-budgets-club-expenditure/expense-reports/:id/approve` | 404 | {"error":"ExpenseReports not found","code":"FIN_EXPENSE_REPORTS_NOT_FOUND","details":{"expense_reportsId":"e2ab2ab7-fc42-4285-a2e6-9b96c6cc2e19"},"requestId":"2e8d8d66-2576-4dec-afcf-39223658c506"} |
| 1121 | POST | `/finance-budgets-club-expenditure/expense-reports/:id/reject` | 404 | {"error":"ExpenseReports not found","code":"FIN_EXPENSE_REPORTS_NOT_FOUND","details":{"expense_reportsId":"e2ab2ab7-fc42-4285-a2e6-9b96c6cc2e19"},"requestId":"17d5ec6b-04ba-42a8-a224-72530cfc57c7"} |
| 1125 | GET | `/finance-budgets-club-expenditure/financial-reports` | 200 |  |
| 1126 | POST | `/finance-budgets-club-expenditure/financial-reports` | 201 |  |
| 1127 | GET | `/finance-budgets-club-expenditure/financial-reports/:id` | 200 |  |
| 1128 | PATCH | `/finance-budgets-club-expenditure/financial-reports/:id` | 200 |  |
| 1132 | GET | `/finance-budgets-club-expenditure/fine-fund-ledger` | 200 |  |
| 1133 | POST | `/finance-budgets-club-expenditure/fine-fund-ledger` | 201 |  |
| 1134 | GET | `/finance-budgets-club-expenditure/fine-fund-ledger/:id` | 200 |  |
| 1135 | PATCH | `/finance-budgets-club-expenditure/fine-fund-ledger/:id` | 200 |  |
| 1139 | GET | `/finance-budgets-club-expenditure/invoices` | 200 |  |
| 1140 | POST | `/finance-budgets-club-expenditure/invoices` | 201 |  |
| 1141 | GET | `/finance-budgets-club-expenditure/invoices/:id` | 200 |  |
| 1142 | PATCH | `/finance-budgets-club-expenditure/invoices/:id` | 200 |  |
| 1143 | POST | `/finance-budgets-club-expenditure/invoices/:id/approve` | 200 |  |
| 1144 | POST | `/finance-budgets-club-expenditure/invoices/:id/reject` | 422 | {"error":"Invalid invoices status transition","code":"FIN_INVOICES_INVALID_TRANSITION","details":{"from":"approved","to":"approved"},"requestId":"8147bbcb-11d7-4539-aa85-a2b86660def5"} |
| 1148 | GET | `/finance-budgets-club-expenditure/purchase-requests` | 200 |  |
| 1149 | POST | `/finance-budgets-club-expenditure/purchase-requests` | 201 |  |
| 1150 | GET | `/finance-budgets-club-expenditure/purchase-requests/:id` | 200 |  |
| 1151 | PATCH | `/finance-budgets-club-expenditure/purchase-requests/:id` | 200 |  |
| 1152 | POST | `/finance-budgets-club-expenditure/purchase-requests/:id/approve` | 200 |  |
| 1153 | POST | `/finance-budgets-club-expenditure/purchase-requests/:id/reject` | 200 |  |
| 1157 | GET | `/finance-budgets-club-expenditure/suppliers` | 200 |  |
| 1158 | POST | `/finance-budgets-club-expenditure/suppliers` | 201 |  |
| 1159 | GET | `/finance-budgets-club-expenditure/suppliers/:id` | 200 |  |
| 1160 | PATCH | `/finance-budgets-club-expenditure/suppliers/:id` | 200 |  |

### fixture-matchweek-manager

| # | Method | Path | Status | Detail |
|---|---|---|---|---|
| 1167 | GET | `/fixture-matchweek-manager/competitions` | 200 |  |
| 1168 | POST | `/fixture-matchweek-manager/competitions` | 201 |  |
| 1169 | GET | `/fixture-matchweek-manager/competitions/:id` | 200 |  |
| 1170 | PATCH | `/fixture-matchweek-manager/competitions/:id` | 200 |  |
| 1174 | GET | `/fixture-matchweek-manager/fixtures` | 200 |  |
| 1175 | POST | `/fixture-matchweek-manager/fixtures` | 201 |  |
| 1176 | GET | `/fixture-matchweek-manager/fixtures/:id` | 200 |  |
| 1177 | PATCH | `/fixture-matchweek-manager/fixtures/:id` | 200 |  |
| 1181 | GET | `/fixture-matchweek-manager/kickoff-changes` | 200 |  |
| 1182 | POST | `/fixture-matchweek-manager/kickoff-changes` | 400 | {"error":"newKickoff must differ from the current kickoff time","code":"FIIXT_VALIDATION_ERROR","requestId":"072b1d1f-8565-43c2-a138-2161fca1797f"} |
| 1183 | GET | `/fixture-matchweek-manager/kickoff-changes/:id` | 200 |  |
| 1184 | PATCH | `/fixture-matchweek-manager/kickoff-changes/:id` | 200 |  |
| 1188 | GET | `/fixture-matchweek-manager/match-reports` | 200 |  |
| 1189 | POST | `/fixture-matchweek-manager/match-reports` | 201 |  |
| 1190 | GET | `/fixture-matchweek-manager/match-reports/:id` | 200 |  |
| 1191 | PATCH | `/fixture-matchweek-manager/match-reports/:id` | 200 |  |
| 1195 | GET | `/fixture-matchweek-manager/matchday-squads` | 200 |  |
| 1196 | POST | `/fixture-matchweek-manager/matchday-squads` | 201 |  |
| 1197 | GET | `/fixture-matchweek-manager/matchday-squads/:id` | 404 | {"error":"Matchday squad selection not found","code":"FIIXT_MATCHDAY_SQUAD_NOT_FOUND","details":{"selectionId":"73005047-efb6-4cb5-8768-e3b22b5494f1"},"requestId":"bc9f151b-4d01-4f47-8707-0cc1fec31207"} |
| 1198 | PATCH | `/fixture-matchweek-manager/matchday-squads/:id` | 404 | {"error":"Matchday squad selection not found","code":"FIIXT_MATCHDAY_SQUAD_NOT_FOUND","details":{"selectionId":"73005047-efb6-4cb5-8768-e3b22b5494f1"},"requestId":"bc92e9e9-76af-419b-b082-ff544a079f10"} |
| 1199 | POST | `/fixture-matchweek-manager/matchday-squads/:id/approve` | 404 | {"error":"Matchday squad selection not found","code":"FIIXT_MATCHDAY_SQUAD_NOT_FOUND","details":{"selectionId":"73005047-efb6-4cb5-8768-e3b22b5494f1"},"requestId":"59b13a12-e77a-4f77-a69f-38879befb476"} |
| 1200 | POST | `/fixture-matchweek-manager/matchday-squads/:id/reject` | 404 | {"error":"Matchday squad selection not found","code":"FIIXT_MATCHDAY_SQUAD_NOT_FOUND","details":{"selectionId":"73005047-efb6-4cb5-8768-e3b22b5494f1"},"requestId":"95374d25-fb96-4821-8617-9799b30181d6"} |
| 1204 | GET | `/fixture-matchweek-manager/matchweek-tasks` | 200 |  |
| 1205 | POST | `/fixture-matchweek-manager/matchweek-tasks` | 404 | {"error":"Matchweek not found","code":"FIIXT_MATCHWEEK_NOT_FOUND","details":{"matchweekId":"73005047-efb6-4cb5-8768-e3b22b5494f1"},"requestId":"bbb066e8-d8dc-4d30-8bf3-148ff75121ab"} |
| 1206 | GET | `/fixture-matchweek-manager/matchweek-tasks/:id` | 404 | {"error":"Matchweek task not found","code":"FIIXT_MATCHWEEK_TASK_NOT_FOUND","details":{"taskId":"73005047-efb6-4cb5-8768-e3b22b5494f1"},"requestId":"6c5b12c1-d62f-4757-8f2a-d77df062a639"} |
| 1207 | PATCH | `/fixture-matchweek-manager/matchweek-tasks/:id` | 404 | {"error":"Matchweek task not found","code":"FIIXT_MATCHWEEK_TASK_NOT_FOUND","details":{"taskId":"73005047-efb6-4cb5-8768-e3b22b5494f1"},"requestId":"1de86f2f-b88b-4b8c-a159-8dc1da1dd70f"} |
| 1211 | GET | `/fixture-matchweek-manager/matchweeks` | 200 |  |
| 1212 | POST | `/fixture-matchweek-manager/matchweeks` | 201 |  |
| 1213 | GET | `/fixture-matchweek-manager/matchweeks/:id` | 404 | {"error":"Matchweek not found","code":"FIIXT_MATCHWEEK_NOT_FOUND","details":{"matchweekId":"73005047-efb6-4cb5-8768-e3b22b5494f1"},"requestId":"41a8e815-0822-4364-8b71-a2955ca00819"} |
| 1214 | PATCH | `/fixture-matchweek-manager/matchweeks/:id` | 404 | {"error":"Matchweek not found","code":"FIIXT_MATCHWEEK_NOT_FOUND","details":{"matchweekId":"73005047-efb6-4cb5-8768-e3b22b5494f1"},"requestId":"7731011c-5e3c-4b83-ad2c-9d55bcfcf452"} |

### injury-management-rehabilitation

| # | Method | Path | Status | Detail |
|---|---|---|---|---|
| 1221 | GET | `/injury-management-rehabilitation/assessments` | 200 |  |
| 1222 | POST | `/injury-management-rehabilitation/assessments` | 404 | {"error":"Injury record not found for assessment","code":"INJURY_ASSESSMENT_INJURY_NOT_FOUND","details":{"injuryId":"06fd5141-f65b-4533-a7eb-15b218ec530b"},"requestId":"19683888-840d-4924-b4f3-196801c10332"} |
| 1223 | GET | `/injury-management-rehabilitation/assessments/:id` | 200 |  |
| 1224 | PATCH | `/injury-management-rehabilitation/assessments/:id` | 200 |  |
| 1228 | GET | `/injury-management-rehabilitation/availability` | 200 |  |
| 1229 | POST | `/injury-management-rehabilitation/availability` | 422 | {"error":"Invalid availability status","code":"INJURY_AVAILABILITY_INVALID_STATUS","details":{"availabilityStatus":"demo availabilityStatus"},"requestId":"972adf25-e009-4e97-917a-144cace0e7b5"} |
| 1230 | GET | `/injury-management-rehabilitation/availability/:id` | 200 |  |
| 1231 | PATCH | `/injury-management-rehabilitation/availability/:id` | 200 |  |
| 1235 | GET | `/injury-management-rehabilitation/clearances` | 200 |  |
| 1236 | POST | `/injury-management-rehabilitation/clearances` | 404 | {"error":"Injury record not found for clearance","code":"INJURY_CLEARANCE_INJURY_NOT_FOUND","details":{"injuryId":"06fd5141-f65b-4533-a7eb-15b218ec530b"},"requestId":"2a34c00d-20be-4da2-ada7-e0ebb7dbff64"} |
| 1237 | GET | `/injury-management-rehabilitation/clearances/:id` | 200 |  |
| 1238 | PATCH | `/injury-management-rehabilitation/clearances/:id` | 422 | {"error":"Invalid clearance status transition","code":"INJURY_CLEARANCE_INVALID_TRANSITION","details":{"reason":"Decided clearances cannot be modified"},"requestId":"a354fc1f-d9f5-4135-814c-98b4cc936e75"} |
| 1239 | POST | `/injury-management-rehabilitation/clearances/:id/approve` | 422 | {"error":"Invalid clearance status transition","code":"INJURY_CLEARANCE_INVALID_TRANSITION","details":{"from":"cleared","to":"cleared"},"requestId":"8fcfdb40-e6ae-4c47-a3cc-66d5c222cc33"} |
| 1240 | POST | `/injury-management-rehabilitation/clearances/:id/reject` | 422 | {"error":"Invalid clearance status transition","code":"INJURY_CLEARANCE_INVALID_TRANSITION","details":{"from":"cleared","to":"withheld"},"requestId":"1e20350d-f8a0-44da-99f5-40c489029fda"} |
| 1244 | GET | `/injury-management-rehabilitation/injuries` | 200 |  |
| 1245 | POST | `/injury-management-rehabilitation/injuries` | 201 |  |
| 1246 | GET | `/injury-management-rehabilitation/injuries/:id` | 200 |  |
| 1247 | PATCH | `/injury-management-rehabilitation/injuries/:id` | 200 |  |
| 1251 | GET | `/injury-management-rehabilitation/milestones` | 200 |  |
| 1252 | POST | `/injury-management-rehabilitation/milestones` | 201 |  |
| 1253 | GET | `/injury-management-rehabilitation/milestones/:id` | 200 |  |
| 1254 | PATCH | `/injury-management-rehabilitation/milestones/:id` | 200 |  |
| 1258 | GET | `/injury-management-rehabilitation/rehab-plans` | 200 |  |
| 1259 | POST | `/injury-management-rehabilitation/rehab-plans` | 201 |  |
| 1260 | GET | `/injury-management-rehabilitation/rehab-plans/:id` | 200 |  |
| 1261 | PATCH | `/injury-management-rehabilitation/rehab-plans/:id` | 200 |  |
| 1265 | GET | `/injury-management-rehabilitation/rehab-sessions` | 200 |  |
| 1266 | POST | `/injury-management-rehabilitation/rehab-sessions` | 201 |  |
| 1267 | GET | `/injury-management-rehabilitation/rehab-sessions/:id` | 404 | {"error":"Rehabilitation session not found","code":"INJURY_REHAB_SESSION_NOT_FOUND","details":{"sessionId":"ab5d7c68-cad0-4bde-9bb2-f00215428a5e"},"requestId":"d3bfce25-dcbd-4c37-860d-fd716bf84f81"} |
| 1268 | PATCH | `/injury-management-rehabilitation/rehab-sessions/:id` | 404 | {"error":"Rehabilitation session not found","code":"INJURY_REHAB_SESSION_NOT_FOUND","details":{"sessionId":"ab5d7c68-cad0-4bde-9bb2-f00215428a5e"},"requestId":"6dc0f361-a953-4832-a96f-e41bbd3c64e5"} |
| 1272 | GET | `/injury-management-rehabilitation/reports` | 200 |  |
| 1273 | POST | `/injury-management-rehabilitation/reports` | 201 |  |
| 1274 | GET | `/injury-management-rehabilitation/reports/:id` | 200 |  |
| 1275 | PATCH | `/injury-management-rehabilitation/reports/:id` | 200 |  |
| 1279 | GET | `/injury-management-rehabilitation/return-to-training` | 200 |  |
| 1280 | POST | `/injury-management-rehabilitation/return-to-training` | 201 |  |
| 1281 | GET | `/injury-management-rehabilitation/return-to-training/:id` | 200 |  |
| 1282 | PATCH | `/injury-management-rehabilitation/return-to-training/:id` | 200 |  |
| 1286 | GET | `/injury-management-rehabilitation/staff-assignments` | 200 |  |
| 1287 | POST | `/injury-management-rehabilitation/staff-assignments` | 201 |  |
| 1288 | GET | `/injury-management-rehabilitation/staff-assignments/:id` | 200 |  |
| 1289 | PATCH | `/injury-management-rehabilitation/staff-assignments/:id` | 200 |  |
| 1293 | GET | `/injury-management-rehabilitation/training-restrictions` | 200 |  |
| 1294 | POST | `/injury-management-rehabilitation/training-restrictions` | 201 |  |
| 1295 | GET | `/injury-management-rehabilitation/training-restrictions/:id` | 404 | {"error":"Training restriction not found","code":"INJURY_TRAINING_RESTRICTION_NOT_FOUND","details":{"restrictionId":"abf260e3-1afe-4533-b6b4-5d0870d7d4df"},"requestId":"c9a1aa99-eeb6-4b5a-b14a-a111f802dbcc"} |
| 1296 | PATCH | `/injury-management-rehabilitation/training-restrictions/:id` | 404 | {"error":"Training restriction not found","code":"INJURY_TRAINING_RESTRICTION_NOT_FOUND","details":{"restrictionId":"abf260e3-1afe-4533-b6b4-5d0870d7d4df"},"requestId":"3cab2030-9833-44c8-b527-f62a46367f64"} |
| 1300 | GET | `/injury-management-rehabilitation/treatment-plans` | 200 |  |
| 1301 | POST | `/injury-management-rehabilitation/treatment-plans` | 201 |  |
| 1302 | GET | `/injury-management-rehabilitation/treatment-plans/:id` | 200 |  |
| 1303 | PATCH | `/injury-management-rehabilitation/treatment-plans/:id` | 200 |  |

### kit-equipment-management

| # | Method | Path | Status | Detail |
|---|---|---|---|---|
| 1310 | GET | `/kit-equipment-management/issues` | 200 |  |
| 1311 | POST | `/kit-equipment-management/issues` | 201 |  |
| 1312 | GET | `/kit-equipment-management/issues/:id` | 200 |  |
| 1313 | PATCH | `/kit-equipment-management/issues/:id` | 200 |  |
| 1317 | GET | `/kit-equipment-management/items` | 200 |  |
| 1318 | POST | `/kit-equipment-management/items` | 201 |  |
| 1319 | GET | `/kit-equipment-management/items/:id` | 200 |  |
| 1320 | PATCH | `/kit-equipment-management/items/:id` | 200 |  |
| 1324 | GET | `/kit-equipment-management/laundry-batches` | 200 |  |
| 1325 | POST | `/kit-equipment-management/laundry-batches` | 201 |  |
| 1326 | GET | `/kit-equipment-management/laundry-batches/:id` | 200 |  |
| 1327 | PATCH | `/kit-equipment-management/laundry-batches/:id` | 200 |  |
| 1331 | GET | `/kit-equipment-management/matchday-kit-plans` | 200 |  |
| 1332 | POST | `/kit-equipment-management/matchday-kit-plans` | 201 |  |
| 1333 | GET | `/kit-equipment-management/matchday-kit-plans/:id` | 200 |  |
| 1334 | PATCH | `/kit-equipment-management/matchday-kit-plans/:id` | 200 |  |
| 1338 | GET | `/kit-equipment-management/orders` | 200 |  |
| 1339 | POST | `/kit-equipment-management/orders` | 201 |  |
| 1340 | GET | `/kit-equipment-management/orders/:id` | 200 |  |
| 1341 | PATCH | `/kit-equipment-management/orders/:id` | 200 |  |
| 1342 | POST | `/kit-equipment-management/orders/:id/approve` | 422 | {"error":"Invalid orders status transition","code":"KIT_ORDERS_INVALID_TRANSITION","details":{"from":"requested","to":"requested"},"requestId":"19684e8f-c5f2-4733-8a1a-5cb3ae88963c"} |
| 1343 | POST | `/kit-equipment-management/orders/:id/reject` | 422 | {"error":"Invalid orders status transition","code":"KIT_ORDERS_INVALID_TRANSITION","details":{"from":"requested","to":"requested"},"requestId":"05ced433-ee56-441f-8974-263a0dc5b1b3"} |
| 1347 | GET | `/kit-equipment-management/readiness-checklists` | 200 |  |
| 1348 | POST | `/kit-equipment-management/readiness-checklists` | 201 |  |
| 1349 | GET | `/kit-equipment-management/readiness-checklists/:id` | 200 |  |
| 1350 | PATCH | `/kit-equipment-management/readiness-checklists/:id` | 200 |  |
| 1354 | GET | `/kit-equipment-management/repairs` | 200 |  |
| 1355 | POST | `/kit-equipment-management/repairs` | 201 |  |
| 1356 | GET | `/kit-equipment-management/repairs/:id` | 200 |  |
| 1357 | PATCH | `/kit-equipment-management/repairs/:id` | 200 |  |
| 1361 | GET | `/kit-equipment-management/stock-levels` | 200 |  |
| 1362 | POST | `/kit-equipment-management/stock-levels` | 201 |  |
| 1363 | GET | `/kit-equipment-management/stock-levels/:id` | 200 |  |
| 1364 | PATCH | `/kit-equipment-management/stock-levels/:id` | 200 |  |

### match-officials-competition-administration

| # | Method | Path | Status | Detail |
|---|---|---|---|---|
| 1371 | GET | `/match-officials-competition-administration/admin-reports` | 200 |  |
| 1372 | POST | `/match-officials-competition-administration/admin-reports` | 201 |  |
| 1373 | GET | `/match-officials-competition-administration/admin-reports/:id` | 200 |  |
| 1374 | PATCH | `/match-officials-competition-administration/admin-reports/:id` | 200 |  |
| 1378 | GET | `/match-officials-competition-administration/appeal-deadlines` | 200 |  |
| 1379 | POST | `/match-officials-competition-administration/appeal-deadlines` | 201 |  |
| 1380 | GET | `/match-officials-competition-administration/appeal-deadlines/:id` | 200 |  |
| 1381 | PATCH | `/match-officials-competition-administration/appeal-deadlines/:id` | 200 |  |
| 1385 | GET | `/match-officials-competition-administration/competition-registrations` | 200 |  |
| 1386 | POST | `/match-officials-competition-administration/competition-registrations` | 201 |  |
| 1387 | GET | `/match-officials-competition-administration/competition-registrations/:id` | 200 |  |
| 1388 | PATCH | `/match-officials-competition-administration/competition-registrations/:id` | 200 |  |
| 1392 | GET | `/match-officials-competition-administration/competition-rules` | 200 |  |
| 1393 | POST | `/match-officials-competition-administration/competition-rules` | 201 |  |
| 1394 | GET | `/match-officials-competition-administration/competition-rules/:id` | 404 | {"error":"CompetitionRules not found","code":"COMP_COMPETITION_RULES_NOT_FOUND","details":{"competition_rulesId":"31bc5029-c5fe-454b-9e12-ec4db5e7898a"},"requestId":"e36c7deb-29bf-4b6f-8d12-d559cd817e66"} |
| 1395 | PATCH | `/match-officials-competition-administration/competition-rules/:id` | 404 | {"error":"CompetitionRules not found","code":"COMP_COMPETITION_RULES_NOT_FOUND","details":{"competition_rulesId":"31bc5029-c5fe-454b-9e12-ec4db5e7898a"},"requestId":"cb988a33-7ccd-4bc4-9e5a-859a15bc860e"} |
| 1396 | POST | `/match-officials-competition-administration/competition-rules/:id/approve` | 404 | {"error":"CompetitionRules not found","code":"COMP_COMPETITION_RULES_NOT_FOUND","details":{"competition_rulesId":"31bc5029-c5fe-454b-9e12-ec4db5e7898a"},"requestId":"47631b26-af08-449d-a0f9-8934969999c9"} |
| 1397 | POST | `/match-officials-competition-administration/competition-rules/:id/reject` | 404 | {"error":"CompetitionRules not found","code":"COMP_COMPETITION_RULES_NOT_FOUND","details":{"competition_rulesId":"31bc5029-c5fe-454b-9e12-ec4db5e7898a"},"requestId":"eccb597b-a2ae-4956-a6e0-c9387104a396"} |
| 1401 | GET | `/match-officials-competition-administration/correspondence` | 200 |  |
| 1402 | POST | `/match-officials-competition-administration/correspondence` | 201 |  |
| 1403 | GET | `/match-officials-competition-administration/correspondence/:id` | 200 |  |
| 1404 | PATCH | `/match-officials-competition-administration/correspondence/:id` | 200 |  |
| 1408 | GET | `/match-officials-competition-administration/deadlines` | 200 |  |
| 1409 | POST | `/match-officials-competition-administration/deadlines` | 201 |  |
| 1410 | GET | `/match-officials-competition-administration/deadlines/:id` | 404 | {"error":"Deadlines not found","code":"COMP_DEADLINES_NOT_FOUND","details":{"deadlinesId":"60be03dc-ba21-4788-8617-d42c5cc1fb4c"},"requestId":"3756b0cc-7e93-496d-93e5-b321c3e879ac"} |
| 1411 | PATCH | `/match-officials-competition-administration/deadlines/:id` | 404 | {"error":"Deadlines not found","code":"COMP_DEADLINES_NOT_FOUND","details":{"deadlinesId":"60be03dc-ba21-4788-8617-d42c5cc1fb4c"},"requestId":"a5ac9e64-e235-4544-af7e-d2c3ad7a02e2"} |
| 1415 | GET | `/match-officials-competition-administration/disciplinary-notices` | 200 |  |
| 1416 | POST | `/match-officials-competition-administration/disciplinary-notices` | 201 |  |
| 1417 | GET | `/match-officials-competition-administration/disciplinary-notices/:id` | 200 |  |
| 1418 | PATCH | `/match-officials-competition-administration/disciplinary-notices/:id` | 200 |  |
| 1422 | GET | `/match-officials-competition-administration/eligibility-checks` | 200 |  |
| 1423 | POST | `/match-officials-competition-administration/eligibility-checks` | 201 |  |
| 1424 | GET | `/match-officials-competition-administration/eligibility-checks/:id` | 200 |  |
| 1425 | PATCH | `/match-officials-competition-administration/eligibility-checks/:id` | 200 |  |
| 1429 | GET | `/match-officials-competition-administration/match-documents` | 200 |  |
| 1430 | POST | `/match-officials-competition-administration/match-documents` | 201 |  |
| 1431 | GET | `/match-officials-competition-administration/match-documents/:id` | 200 |  |
| 1432 | PATCH | `/match-officials-competition-administration/match-documents/:id` | 200 |  |
| 1436 | GET | `/match-officials-competition-administration/match-officials` | 200 |  |
| 1437 | POST | `/match-officials-competition-administration/match-officials` | 201 |  |
| 1438 | GET | `/match-officials-competition-administration/match-officials/:id` | 404 | {"error":"MatchOfficials not found","code":"COMP_MATCH_OFFICIALS_NOT_FOUND","details":{"match_officialsId":"8fb5d40e-7df4-45c1-8975-8e3a1ccaf728"},"requestId":"028d00e7-e18c-41f5-85f6-ad49572c63f8"} |
| 1439 | PATCH | `/match-officials-competition-administration/match-officials/:id` | 404 | {"error":"MatchOfficials not found","code":"COMP_MATCH_OFFICIALS_NOT_FOUND","details":{"match_officialsId":"8fb5d40e-7df4-45c1-8975-8e3a1ccaf728"},"requestId":"cb613482-2ec4-4cc5-9482-7f4079fb4a6b"} |

### matchday-operations-incident-centre

| # | Method | Path | Status | Detail |
|---|---|---|---|---|
| 1446 | GET | `/matchday-operations-incident-centre/checklist-items` | 200 |  |
| 1447 | POST | `/matchday-operations-incident-centre/checklist-items` | 201 |  |
| 1448 | GET | `/matchday-operations-incident-centre/checklist-items/:id` | 200 |  |
| 1449 | PATCH | `/matchday-operations-incident-centre/checklist-items/:id` | 200 |  |
| 1450 | POST | `/matchday-operations-incident-centre/checklist-items/:id/complete` | 200 |  |
| 1454 | GET | `/matchday-operations-incident-centre/emergency-procedures` | 200 |  |
| 1455 | POST | `/matchday-operations-incident-centre/emergency-procedures` | 201 |  |
| 1456 | GET | `/matchday-operations-incident-centre/emergency-procedures/:id` | 200 |  |
| 1457 | PATCH | `/matchday-operations-incident-centre/emergency-procedures/:id` | 200 |  |
| 1458 | POST | `/matchday-operations-incident-centre/emergency-procedures/:id/approve` | 200 |  |
| 1462 | GET | `/matchday-operations-incident-centre/incidents` | 200 |  |
| 1463 | POST | `/matchday-operations-incident-centre/incidents` | 201 |  |
| 1464 | GET | `/matchday-operations-incident-centre/incidents/:id` | 200 |  |
| 1465 | PATCH | `/matchday-operations-incident-centre/incidents/:id` | 200 |  |
| 1466 | POST | `/matchday-operations-incident-centre/incidents/:id/resolve` | 200 |  |
| 1470 | GET | `/matchday-operations-incident-centre/matchday-plans` | 200 |  |
| 1471 | POST | `/matchday-operations-incident-centre/matchday-plans` | 201 |  |
| 1472 | GET | `/matchday-operations-incident-centre/matchday-plans/:id` | 200 |  |
| 1473 | PATCH | `/matchday-operations-incident-centre/matchday-plans/:id` | 200 |  |
| 1474 | POST | `/matchday-operations-incident-centre/matchday-plans/:id/approve` | 200 |  |

### media-communications-management

| # | Method | Path | Status | Detail |
|---|---|---|---|---|
| 1481 | GET | `/media-communications-management/accreditations` | 200 |  |
| 1482 | POST | `/media-communications-management/accreditations` | 201 |  |
| 1483 | GET | `/media-communications-management/accreditations/:id` | 200 |  |
| 1484 | PATCH | `/media-communications-management/accreditations/:id` | 200 |  |
| 1485 | POST | `/media-communications-management/accreditations/:id/approve` | 200 |  |
| 1489 | GET | `/media-communications-management/media-requests` | 200 |  |
| 1490 | POST | `/media-communications-management/media-requests` | 201 |  |
| 1491 | GET | `/media-communications-management/media-requests/:id` | 200 |  |
| 1492 | PATCH | `/media-communications-management/media-requests/:id` | 200 |  |
| 1493 | POST | `/media-communications-management/media-requests/:id/approve` | 200 |  |
| 1497 | GET | `/media-communications-management/press-conferences` | 200 |  |
| 1498 | POST | `/media-communications-management/press-conferences` | 201 |  |
| 1499 | GET | `/media-communications-management/press-conferences/:id` | 200 |  |
| 1500 | PATCH | `/media-communications-management/press-conferences/:id` | 200 |  |
| 1504 | GET | `/media-communications-management/statements` | 200 |  |
| 1505 | POST | `/media-communications-management/statements` | 201 |  |
| 1506 | GET | `/media-communications-management/statements/:id` | 200 |  |
| 1507 | PATCH | `/media-communications-management/statements/:id` | 200 |  |
| 1508 | POST | `/media-communications-management/statements/:id/approve` | 200 |  |

### media-marketing-club-communications

| # | Method | Path | Status | Detail |
|---|---|---|---|---|
| 1515 | GET | `/media-marketing-club-communications/approvals` | 200 |  |
| 1516 | POST | `/media-marketing-club-communications/approvals` | 201 |  |
| 1517 | GET | `/media-marketing-club-communications/approvals/:id` | 200 |  |
| 1518 | PATCH | `/media-marketing-club-communications/approvals/:id` | 200 |  |
| 1519 | POST | `/media-marketing-club-communications/approvals/:id/approve` | 200 |  |
| 1520 | POST | `/media-marketing-club-communications/approvals/:id/reject` | 200 |  |
| 1524 | GET | `/media-marketing-club-communications/calendar-entries` | 200 |  |
| 1525 | POST | `/media-marketing-club-communications/calendar-entries` | 201 |  |
| 1526 | GET | `/media-marketing-club-communications/calendar-entries/:id` | 200 |  |
| 1527 | PATCH | `/media-marketing-club-communications/calendar-entries/:id` | 200 |  |
| 1531 | GET | `/media-marketing-club-communications/campaigns` | 200 |  |
| 1532 | POST | `/media-marketing-club-communications/campaigns` | 201 |  |
| 1533 | GET | `/media-marketing-club-communications/campaigns/:id` | 200 |  |
| 1534 | PATCH | `/media-marketing-club-communications/campaigns/:id` | 200 |  |
| 1535 | POST | `/media-marketing-club-communications/campaigns/:id/approve` | 200 |  |
| 1539 | GET | `/media-marketing-club-communications/content-items` | 200 |  |
| 1540 | POST | `/media-marketing-club-communications/content-items` | 201 |  |
| 1541 | GET | `/media-marketing-club-communications/content-items/:id` | 200 |  |
| 1542 | PATCH | `/media-marketing-club-communications/content-items/:id` | 200 |  |
| 1543 | POST | `/media-marketing-club-communications/content-items/:id/approve` | 200 |  |
| 1544 | POST | `/media-marketing-club-communications/content-items/:id/publish` | 200 |  |
| 1548 | GET | `/media-marketing-club-communications/crisis-cases` | 200 |  |
| 1549 | POST | `/media-marketing-club-communications/crisis-cases` | 201 |  |
| 1550 | GET | `/media-marketing-club-communications/crisis-cases/:id` | 200 |  |
| 1551 | PATCH | `/media-marketing-club-communications/crisis-cases/:id` | 200 |  |
| 1552 | POST | `/media-marketing-club-communications/crisis-cases/:id/resolve` | 200 |  |
| 1556 | GET | `/media-marketing-club-communications/interviews` | 200 |  |
| 1557 | POST | `/media-marketing-club-communications/interviews` | 201 |  |
| 1558 | GET | `/media-marketing-club-communications/interviews/:id` | 200 |  |
| 1559 | PATCH | `/media-marketing-club-communications/interviews/:id` | 200 |  |
| 1563 | GET | `/media-marketing-club-communications/performance-reports` | 200 |  |
| 1564 | POST | `/media-marketing-club-communications/performance-reports` | 201 |  |
| 1565 | GET | `/media-marketing-club-communications/performance-reports/:id` | 200 |  |
| 1566 | PATCH | `/media-marketing-club-communications/performance-reports/:id` | 200 |  |
| 1570 | GET | `/media-marketing-club-communications/production-requests` | 200 |  |
| 1571 | POST | `/media-marketing-club-communications/production-requests` | 201 |  |
| 1572 | GET | `/media-marketing-club-communications/production-requests/:id` | 200 |  |
| 1573 | PATCH | `/media-marketing-club-communications/production-requests/:id` | 200 |  |

### medical-performance-coordination

| # | Method | Path | Status | Detail |
|---|---|---|---|---|
| 1580 | GET | `/medical-performance-coordination/appointments` | 200 |  |
| 1581 | POST | `/medical-performance-coordination/appointments` | 201 |  |
| 1582 | GET | `/medical-performance-coordination/appointments/:id` | 200 |  |
| 1583 | PATCH | `/medical-performance-coordination/appointments/:id` | 200 |  |
| 1587 | GET | `/medical-performance-coordination/availability-feed` | 200 |  |
| 1588 | POST | `/medical-performance-coordination/availability-feed` | 201 |  |
| 1589 | GET | `/medical-performance-coordination/availability-feed/:id` | 200 |  |
| 1590 | PATCH | `/medical-performance-coordination/availability-feed/:id` | 200 |  |
| 1594 | GET | `/medical-performance-coordination/clearance-requests` | 200 |  |
| 1595 | POST | `/medical-performance-coordination/clearance-requests` | 201 |  |
| 1596 | GET | `/medical-performance-coordination/clearance-requests/:id` | 200 |  |
| 1597 | PATCH | `/medical-performance-coordination/clearance-requests/:id` | 200 |  |
| 1598 | POST | `/medical-performance-coordination/clearance-requests/:id/approve` | 200 |  |
| 1599 | POST | `/medical-performance-coordination/clearance-requests/:id/reject` | 200 |  |
| 1603 | GET | `/medical-performance-coordination/coordination-tasks` | 200 |  |
| 1604 | POST | `/medical-performance-coordination/coordination-tasks` | 201 |  |
| 1605 | GET | `/medical-performance-coordination/coordination-tasks/:id` | 200 |  |
| 1606 | PATCH | `/medical-performance-coordination/coordination-tasks/:id` | 200 |  |
| 1610 | GET | `/medical-performance-coordination/matchday-cover` | 200 |  |
| 1611 | POST | `/medical-performance-coordination/matchday-cover` | 201 |  |
| 1612 | GET | `/medical-performance-coordination/matchday-cover/:id` | 200 |  |
| 1613 | PATCH | `/medical-performance-coordination/matchday-cover/:id` | 200 |  |
| 1617 | GET | `/medical-performance-coordination/screening-schedules` | 200 |  |
| 1618 | POST | `/medical-performance-coordination/screening-schedules` | 201 |  |
| 1619 | GET | `/medical-performance-coordination/screening-schedules/:id` | 200 |  |
| 1620 | PATCH | `/medical-performance-coordination/screening-schedules/:id` | 200 |  |
| 1624 | GET | `/medical-performance-coordination/staff-rosters` | 200 |  |
| 1625 | POST | `/medical-performance-coordination/staff-rosters` | 201 |  |
| 1626 | GET | `/medical-performance-coordination/staff-rosters/:id` | 200 |  |
| 1627 | PATCH | `/medical-performance-coordination/staff-rosters/:id` | 200 |  |
| 1631 | GET | `/medical-performance-coordination/supplies` | 200 |  |
| 1632 | POST | `/medical-performance-coordination/supplies` | 201 |  |
| 1633 | GET | `/medical-performance-coordination/supplies/:id` | 200 |  |
| 1634 | PATCH | `/medical-performance-coordination/supplies/:id` | 200 |  |
| 1638 | GET | `/medical-performance-coordination/system-links` | 200 |  |
| 1639 | POST | `/medical-performance-coordination/system-links` | 409 | {"error":"An active link already exists for this external reference","code":"MEDP_SYSTEM_LINK_DUPLICATE","details":{"externalSystem":"demo externalSystem","externalRef":"demo externalRef","existingLinkId":"a66d7a9d-301b- |
| 1640 | GET | `/medical-performance-coordination/system-links/:id` | 200 |  |
| 1641 | PATCH | `/medical-performance-coordination/system-links/:id` | 200 |  |
| 1645 | GET | `/medical-performance-coordination/treatment-rooms` | 200 |  |
| 1646 | POST | `/medical-performance-coordination/treatment-rooms` | 422 | {"error":"Treatment room booking end must be after its start","code":"MEDP_TREATMENT_ROOM_INVALID_WINDOW","details":{"startsAt":"2026-12-12T15:00:00Z","endsAt":"2026-12-12T15:00:00Z"},"requestId":"f340824b-e6cc-4d47-8137 |
| 1647 | GET | `/medical-performance-coordination/treatment-rooms/:id` | 404 | {"error":"Treatment room booking not found","code":"MEDP_TREATMENT_ROOM_NOT_FOUND","details":{"bookingId":"fa374cfc-97da-4552-8065-b9a14ca93a14"},"requestId":"d8d7aaeb-bf8b-46e8-9d89-e494cdd0d45e"} |
| 1648 | PATCH | `/medical-performance-coordination/treatment-rooms/:id` | 404 | {"error":"Treatment room booking not found","code":"MEDP_TREATMENT_ROOM_NOT_FOUND","details":{"bookingId":"fa374cfc-97da-4552-8065-b9a14ca93a14"},"requestId":"2e8f7736-ec3d-4081-9448-da6576febbd9"} |

### nutrition-catering-management

| # | Method | Path | Status | Detail |
|---|---|---|---|---|
| 1655 | GET | `/nutrition-catering-management/catering-orders` | 200 |  |
| 1656 | POST | `/nutrition-catering-management/catering-orders` | 201 |  |
| 1657 | GET | `/nutrition-catering-management/catering-orders/:id` | 200 |  |
| 1658 | PATCH | `/nutrition-catering-management/catering-orders/:id` | 200 |  |
| 1662 | GET | `/nutrition-catering-management/dietary-requirements` | 200 |  |
| 1663 | POST | `/nutrition-catering-management/dietary-requirements` | 201 |  |
| 1664 | GET | `/nutrition-catering-management/dietary-requirements/:id` | 200 |  |
| 1665 | PATCH | `/nutrition-catering-management/dietary-requirements/:id` | 200 |  |
| 1669 | GET | `/nutrition-catering-management/feedback` | 200 |  |
| 1670 | POST | `/nutrition-catering-management/feedback` | 201 |  |
| 1671 | GET | `/nutrition-catering-management/feedback/:id` | 200 |  |
| 1672 | PATCH | `/nutrition-catering-management/feedback/:id` | 200 |  |
| 1676 | GET | `/nutrition-catering-management/matchday-catering` | 200 |  |
| 1677 | POST | `/nutrition-catering-management/matchday-catering` | 201 |  |
| 1678 | GET | `/nutrition-catering-management/matchday-catering/:id` | 200 |  |
| 1679 | PATCH | `/nutrition-catering-management/matchday-catering/:id` | 200 |  |
| 1683 | GET | `/nutrition-catering-management/meal-plans` | 200 |  |
| 1684 | POST | `/nutrition-catering-management/meal-plans` | 201 |  |
| 1685 | GET | `/nutrition-catering-management/meal-plans/:id` | 200 |  |
| 1686 | PATCH | `/nutrition-catering-management/meal-plans/:id` | 200 |  |
| 1690 | GET | `/nutrition-catering-management/menus` | 200 |  |
| 1691 | POST | `/nutrition-catering-management/menus` | 201 |  |
| 1692 | GET | `/nutrition-catering-management/menus/:id` | 200 |  |
| 1693 | PATCH | `/nutrition-catering-management/menus/:id` | 200 |  |
| 1694 | POST | `/nutrition-catering-management/menus/:id/approve` | 200 |  |
| 1695 | POST | `/nutrition-catering-management/menus/:id/reject` | 422 | {"error":"Invalid menus status transition","code":"NUTR_MENUS_INVALID_TRANSITION","details":{"from":"approved","to":"approved"},"requestId":"dfb59841-a1af-44a1-994b-c3f3ed93c6ff"} |
| 1699 | GET | `/nutrition-catering-management/stock-items` | 200 |  |
| 1700 | POST | `/nutrition-catering-management/stock-items` | 201 |  |
| 1701 | GET | `/nutrition-catering-management/stock-items/:id` | 200 |  |
| 1702 | PATCH | `/nutrition-catering-management/stock-items/:id` | 200 |  |
| 1706 | GET | `/nutrition-catering-management/supplement-approvals` | 200 |  |
| 1707 | POST | `/nutrition-catering-management/supplement-approvals` | 201 |  |
| 1708 | GET | `/nutrition-catering-management/supplement-approvals/:id` | 200 |  |
| 1709 | PATCH | `/nutrition-catering-management/supplement-approvals/:id` | 200 |  |
| 1710 | POST | `/nutrition-catering-management/supplement-approvals/:id/approve` | 200 |  |
| 1711 | POST | `/nutrition-catering-management/supplement-approvals/:id/reject` | 200 |  |

### player-discipline-fines-behaviour-management

| # | Method | Path | Status | Detail |
|---|---|---|---|---|
| 1718 | GET | `/player-discipline-fines-behaviour-management/appeals` | 200 |  |
| 1719 | POST | `/player-discipline-fines-behaviour-management/appeals` | 201 |  |
| 1720 | GET | `/player-discipline-fines-behaviour-management/appeals/:id` | 200 |  |
| 1721 | PATCH | `/player-discipline-fines-behaviour-management/appeals/:id` | 200 |  |
| 1722 | POST | `/player-discipline-fines-behaviour-management/appeals/:id/approve` | 422 | {"error":"Invalid appeals status transition","code":"DISC_APPEALS_INVALID_TRANSITION","details":{"from":"submitted","to":"submitted"},"requestId":"01b2f5fb-5ca9-4982-a99c-939176dbf7a7"} |
| 1723 | POST | `/player-discipline-fines-behaviour-management/appeals/:id/reject` | 422 | {"error":"Invalid appeals status transition","code":"DISC_APPEALS_INVALID_TRANSITION","details":{"from":"submitted","to":"submitted"},"requestId":"becf8f9e-e52c-4bd7-9412-1bae7c9e676d"} |
| 1727 | GET | `/player-discipline-fines-behaviour-management/categories` | 200 |  |
| 1728 | POST | `/player-discipline-fines-behaviour-management/categories` | 201 |  |
| 1729 | GET | `/player-discipline-fines-behaviour-management/categories/:id` | 200 |  |
| 1730 | PATCH | `/player-discipline-fines-behaviour-management/categories/:id` | 200 |  |
| 1734 | GET | `/player-discipline-fines-behaviour-management/exemptions` | 200 |  |
| 1735 | POST | `/player-discipline-fines-behaviour-management/exemptions` | 201 |  |
| 1736 | GET | `/player-discipline-fines-behaviour-management/exemptions/:id` | 200 |  |
| 1737 | PATCH | `/player-discipline-fines-behaviour-management/exemptions/:id` | 200 |  |
| 1738 | POST | `/player-discipline-fines-behaviour-management/exemptions/:id/approve` | 200 |  |
| 1739 | POST | `/player-discipline-fines-behaviour-management/exemptions/:id/reject` | 200 |  |
| 1743 | GET | `/player-discipline-fines-behaviour-management/fine-fund-entries` | 200 |  |
| 1744 | POST | `/player-discipline-fines-behaviour-management/fine-fund-entries` | 201 |  |
| 1745 | GET | `/player-discipline-fines-behaviour-management/fine-fund-entries/:id` | 200 |  |
| 1746 | PATCH | `/player-discipline-fines-behaviour-management/fine-fund-entries/:id` | 200 |  |
| 1750 | GET | `/player-discipline-fines-behaviour-management/incidents` | 200 |  |
| 1751 | POST | `/player-discipline-fines-behaviour-management/incidents` | 201 |  |
| 1752 | GET | `/player-discipline-fines-behaviour-management/incidents/:id` | 200 |  |
| 1753 | PATCH | `/player-discipline-fines-behaviour-management/incidents/:id` | 200 |  |
| 1757 | GET | `/player-discipline-fines-behaviour-management/policies` | 200 |  |
| 1758 | POST | `/player-discipline-fines-behaviour-management/policies` | 201 |  |
| 1759 | GET | `/player-discipline-fines-behaviour-management/policies/:id` | 200 |  |
| 1760 | PATCH | `/player-discipline-fines-behaviour-management/policies/:id` | 200 |  |
| 1761 | POST | `/player-discipline-fines-behaviour-management/policies/:id/approve` | 200 |  |
| 1762 | POST | `/player-discipline-fines-behaviour-management/policies/:id/reject` | 422 | {"error":"Invalid policies status transition","code":"DISC_POLICIES_INVALID_TRANSITION","details":{"from":"active","to":"active"},"requestId":"ca031673-f7ed-4016-b9a6-916a45c5e09b"} |
| 1766 | GET | `/player-discipline-fines-behaviour-management/reports` | 200 |  |
| 1767 | POST | `/player-discipline-fines-behaviour-management/reports` | 201 |  |
| 1768 | GET | `/player-discipline-fines-behaviour-management/reports/:id` | 200 |  |
| 1769 | PATCH | `/player-discipline-fines-behaviour-management/reports/:id` | 200 |  |
| 1773 | GET | `/player-discipline-fines-behaviour-management/sanction-notifications` | 200 |  |
| 1774 | POST | `/player-discipline-fines-behaviour-management/sanction-notifications` | 201 |  |
| 1775 | GET | `/player-discipline-fines-behaviour-management/sanction-notifications/:id` | 200 |  |
| 1776 | PATCH | `/player-discipline-fines-behaviour-management/sanction-notifications/:id` | 200 |  |
| 1780 | GET | `/player-discipline-fines-behaviour-management/sanctions` | 200 |  |
| 1781 | POST | `/player-discipline-fines-behaviour-management/sanctions` | 201 |  |
| 1782 | GET | `/player-discipline-fines-behaviour-management/sanctions/:id` | 404 | {"error":"Sanctions not found","code":"DISC_SANCTIONS_NOT_FOUND","details":{"sanctionsId":"c016066f-4fbd-40be-9955-e1fe058a5a5b"},"requestId":"e028b0f3-24bc-4610-828c-56ee24a0d11b"} |
| 1783 | PATCH | `/player-discipline-fines-behaviour-management/sanctions/:id` | 404 | {"error":"Sanctions not found","code":"DISC_SANCTIONS_NOT_FOUND","details":{"sanctionsId":"c016066f-4fbd-40be-9955-e1fe058a5a5b"},"requestId":"ede04f0f-ea28-4387-a705-7d3bb061b5d2"} |
| 1784 | POST | `/player-discipline-fines-behaviour-management/sanctions/:id/approve` | 404 | {"error":"Sanctions not found","code":"DISC_SANCTIONS_NOT_FOUND","details":{"sanctionsId":"c016066f-4fbd-40be-9955-e1fe058a5a5b"},"requestId":"6d822efb-a923-4a58-aa63-eeb11bfc1bbe"} |
| 1785 | POST | `/player-discipline-fines-behaviour-management/sanctions/:id/reject` | 404 | {"error":"Sanctions not found","code":"DISC_SANCTIONS_NOT_FOUND","details":{"sanctionsId":"c016066f-4fbd-40be-9955-e1fe058a5a5b"},"requestId":"d1a31200-aa0b-425b-9523-4f6a25a3cd11"} |

### player-performance-sports-science

| # | Method | Path | Status | Detail |
|---|---|---|---|---|
| 1792 | GET | `/player-performance-sports-science/fitness-results` | 200 |  |
| 1793 | POST | `/player-performance-sports-science/fitness-results` | 404 | {"error":"Referenced fitness test not found","code":"PERF_FITNESS_RESULT_TEST_NOT_FOUND","details":{"testId":"a9c52118-0d06-4891-bead-80b39ee3247e"},"requestId":"104f062e-0b91-4401-ba43-f6719964b575"} |
| 1794 | GET | `/player-performance-sports-science/fitness-results/:id` | 404 | {"error":"Fitness result not found","code":"PERF_FITNESS_RESULT_NOT_FOUND","details":{"fitnessResultId":"68776162-85d4-4e89-b7ae-3bda4b33ef87"},"requestId":"3cd3140f-e635-4bfa-95cf-310638731a09"} |
| 1795 | PATCH | `/player-performance-sports-science/fitness-results/:id` | 404 | {"error":"Fitness result not found","code":"PERF_FITNESS_RESULT_NOT_FOUND","details":{"fitnessResultId":"68776162-85d4-4e89-b7ae-3bda4b33ef87"},"requestId":"c74e457c-b906-4340-b3bb-4b3bc49db659"} |
| 1799 | GET | `/player-performance-sports-science/fitness-tests` | 200 |  |
| 1800 | POST | `/player-performance-sports-science/fitness-tests` | 201 |  |
| 1801 | GET | `/player-performance-sports-science/fitness-tests/:id` | 200 |  |
| 1802 | PATCH | `/player-performance-sports-science/fitness-tests/:id` | 200 |  |
| 1806 | GET | `/player-performance-sports-science/gps-imports` | 200 |  |
| 1807 | POST | `/player-performance-sports-science/gps-imports` | 201 |  |
| 1808 | GET | `/player-performance-sports-science/gps-imports/:id` | 200 |  |
| 1809 | PATCH | `/player-performance-sports-science/gps-imports/:id` | 200 |  |
| 1813 | GET | `/player-performance-sports-science/match-summaries` | 200 |  |
| 1814 | POST | `/player-performance-sports-science/match-summaries` | 201 |  |
| 1815 | GET | `/player-performance-sports-science/match-summaries/:id` | 200 |  |
| 1816 | PATCH | `/player-performance-sports-science/match-summaries/:id` | 200 |  |
| 1820 | GET | `/player-performance-sports-science/objectives` | 200 |  |
| 1821 | POST | `/player-performance-sports-science/objectives` | 201 |  |
| 1822 | GET | `/player-performance-sports-science/objectives/:id` | 200 |  |
| 1823 | PATCH | `/player-performance-sports-science/objectives/:id` | 200 |  |
| 1827 | GET | `/player-performance-sports-science/programmes` | 200 |  |
| 1828 | POST | `/player-performance-sports-science/programmes` | 201 |  |
| 1829 | GET | `/player-performance-sports-science/programmes/:id` | 200 |  |
| 1830 | PATCH | `/player-performance-sports-science/programmes/:id` | 200 |  |
| 1834 | GET | `/player-performance-sports-science/recovery-activities` | 200 |  |
| 1835 | POST | `/player-performance-sports-science/recovery-activities` | 201 |  |
| 1836 | GET | `/player-performance-sports-science/recovery-activities/:id` | 200 |  |
| 1837 | PATCH | `/player-performance-sports-science/recovery-activities/:id` | 200 |  |
| 1841 | GET | `/player-performance-sports-science/review-meetings` | 200 |  |
| 1842 | POST | `/player-performance-sports-science/review-meetings` | 201 |  |
| 1843 | GET | `/player-performance-sports-science/review-meetings/:id` | 200 |  |
| 1844 | PATCH | `/player-performance-sports-science/review-meetings/:id` | 200 |  |
| 1848 | GET | `/player-performance-sports-science/training-loads` | 200 |  |
| 1849 | POST | `/player-performance-sports-science/training-loads` | 201 |  |
| 1850 | GET | `/player-performance-sports-science/training-loads/:id` | 200 |  |
| 1851 | PATCH | `/player-performance-sports-science/training-loads/:id` | 200 |  |
| 1855 | GET | `/player-performance-sports-science/workload-alerts` | 200 |  |
| 1856 | POST | `/player-performance-sports-science/workload-alerts` | 201 |  |
| 1857 | GET | `/player-performance-sports-science/workload-alerts/:id` | 200 |  |
| 1858 | PATCH | `/player-performance-sports-science/workload-alerts/:id` | 200 |  |

### player-pr-personal-branding-reputation

| # | Method | Path | Status | Detail |
|---|---|---|---|---|
| 1865 | GET | `/player-pr-personal-branding-reputation/asset-library` | 200 |  |
| 1866 | POST | `/player-pr-personal-branding-reputation/asset-library` | 201 |  |
| 1867 | GET | `/player-pr-personal-branding-reputation/asset-library/:id` | 200 |  |
| 1868 | PATCH | `/player-pr-personal-branding-reputation/asset-library/:id` | 200 |  |
| 1872 | GET | `/player-pr-personal-branding-reputation/brand-partnerships` | 200 |  |
| 1873 | POST | `/player-pr-personal-branding-reputation/brand-partnerships` | 201 |  |
| 1874 | GET | `/player-pr-personal-branding-reputation/brand-partnerships/:id` | 200 |  |
| 1875 | PATCH | `/player-pr-personal-branding-reputation/brand-partnerships/:id` | 200 |  |
| 1879 | GET | `/player-pr-personal-branding-reputation/brand-profiles` | 200 |  |
| 1880 | POST | `/player-pr-personal-branding-reputation/brand-profiles` | 201 |  |
| 1881 | GET | `/player-pr-personal-branding-reputation/brand-profiles/:id` | 404 | {"error":"BrandProfiles not found","code":"PPR_BRAND_PROFILES_NOT_FOUND","details":{"brand_profilesId":"67e6bbd3-7ef2-42b1-a839-532c875aff81"},"requestId":"3986e333-a993-4ecd-809d-0a27589146e7"} |
| 1882 | PATCH | `/player-pr-personal-branding-reputation/brand-profiles/:id` | 404 | {"error":"BrandProfiles not found","code":"PPR_BRAND_PROFILES_NOT_FOUND","details":{"brand_profilesId":"67e6bbd3-7ef2-42b1-a839-532c875aff81"},"requestId":"c9290edd-1a0a-483f-a3c6-7dd5f8dedcc2"} |
| 1886 | GET | `/player-pr-personal-branding-reputation/briefings` | 200 |  |
| 1887 | POST | `/player-pr-personal-branding-reputation/briefings` | 201 |  |
| 1888 | GET | `/player-pr-personal-branding-reputation/briefings/:id` | 200 |  |
| 1889 | PATCH | `/player-pr-personal-branding-reputation/briefings/:id` | 200 |  |
| 1893 | GET | `/player-pr-personal-branding-reputation/content-calendar` | 200 |  |
| 1894 | POST | `/player-pr-personal-branding-reputation/content-calendar` | 201 |  |
| 1895 | GET | `/player-pr-personal-branding-reputation/content-calendar/:id` | 200 |  |
| 1896 | PATCH | `/player-pr-personal-branding-reputation/content-calendar/:id` | 200 |  |
| 1897 | POST | `/player-pr-personal-branding-reputation/content-calendar/:id/approve` | 200 |  |
| 1898 | POST | `/player-pr-personal-branding-reputation/content-calendar/:id/reject` | 422 | {"error":"Invalid content-calendar status transition","code":"PPR_CONTENT_CALENDAR_INVALID_TRANSITION","details":{"from":"approved","to":"approved"},"requestId":"f43df7e7-b2db-4e8e-a58a-9ff4d8b5afaa"} |
| 1902 | GET | `/player-pr-personal-branding-reputation/image-rights-consents` | 200 |  |
| 1903 | POST | `/player-pr-personal-branding-reputation/image-rights-consents` | 201 |  |
| 1904 | GET | `/player-pr-personal-branding-reputation/image-rights-consents/:id` | 200 |  |
| 1905 | PATCH | `/player-pr-personal-branding-reputation/image-rights-consents/:id` | 200 |  |
| 1909 | GET | `/player-pr-personal-branding-reputation/media-appearances` | 200 |  |
| 1910 | POST | `/player-pr-personal-branding-reputation/media-appearances` | 201 |  |
| 1911 | GET | `/player-pr-personal-branding-reputation/media-appearances/:id` | 200 |  |
| 1912 | PATCH | `/player-pr-personal-branding-reputation/media-appearances/:id` | 200 |  |
| 1916 | GET | `/player-pr-personal-branding-reputation/media-requests` | 200 |  |
| 1917 | POST | `/player-pr-personal-branding-reputation/media-requests` | 201 |  |
| 1918 | GET | `/player-pr-personal-branding-reputation/media-requests/:id` | 404 | {"error":"MediaRequests not found","code":"PPR_MEDIA_REQUESTS_NOT_FOUND","details":{"media_requestsId":"495f6610-fdd5-4184-9e3d-72a991d41949"},"requestId":"49b28ff0-0103-4b9d-b202-bdcca2d594c8"} |
| 1919 | PATCH | `/player-pr-personal-branding-reputation/media-requests/:id` | 404 | {"error":"MediaRequests not found","code":"PPR_MEDIA_REQUESTS_NOT_FOUND","details":{"media_requestsId":"495f6610-fdd5-4184-9e3d-72a991d41949"},"requestId":"9582ecce-91a7-4776-b885-54f8e9171241"} |
| 1920 | POST | `/player-pr-personal-branding-reputation/media-requests/:id/approve` | 404 | {"error":"MediaRequests not found","code":"PPR_MEDIA_REQUESTS_NOT_FOUND","details":{"media_requestsId":"495f6610-fdd5-4184-9e3d-72a991d41949"},"requestId":"bb65da42-2f8a-4b39-b8d0-fb72bf590ff0"} |
| 1921 | POST | `/player-pr-personal-branding-reputation/media-requests/:id/reject` | 404 | {"error":"MediaRequests not found","code":"PPR_MEDIA_REQUESTS_NOT_FOUND","details":{"media_requestsId":"495f6610-fdd5-4184-9e3d-72a991d41949"},"requestId":"a88c8824-fa83-4a83-892a-68bc555d14c2"} |
| 1925 | GET | `/player-pr-personal-branding-reputation/media-training` | 200 |  |
| 1926 | POST | `/player-pr-personal-branding-reputation/media-training` | 201 |  |
| 1927 | GET | `/player-pr-personal-branding-reputation/media-training/:id` | 404 | {"error":"MediaTraining not found","code":"PPR_MEDIA_TRAINING_NOT_FOUND","details":{"media_trainingId":"495f6610-fdd5-4184-9e3d-72a991d41949"},"requestId":"827d15c2-89c8-4234-9e6e-a0558c1d25ed"} |
| 1928 | PATCH | `/player-pr-personal-branding-reputation/media-training/:id` | 404 | {"error":"MediaTraining not found","code":"PPR_MEDIA_TRAINING_NOT_FOUND","details":{"media_trainingId":"495f6610-fdd5-4184-9e3d-72a991d41949"},"requestId":"f70ef068-419a-4926-b1da-bb8ecc939c00"} |
| 1932 | GET | `/player-pr-personal-branding-reputation/reputation-incidents` | 200 |  |
| 1933 | POST | `/player-pr-personal-branding-reputation/reputation-incidents` | 201 |  |
| 1934 | GET | `/player-pr-personal-branding-reputation/reputation-incidents/:id` | 200 |  |
| 1935 | PATCH | `/player-pr-personal-branding-reputation/reputation-incidents/:id` | 200 |  |
| 1939 | GET | `/player-pr-personal-branding-reputation/sponsor-obligations` | 200 |  |
| 1940 | POST | `/player-pr-personal-branding-reputation/sponsor-obligations` | 201 |  |
| 1941 | GET | `/player-pr-personal-branding-reputation/sponsor-obligations/:id` | 200 |  |
| 1942 | PATCH | `/player-pr-personal-branding-reputation/sponsor-obligations/:id` | 200 |  |
| 1946 | GET | `/player-pr-personal-branding-reputation/statements` | 200 |  |
| 1947 | POST | `/player-pr-personal-branding-reputation/statements` | 201 |  |
| 1948 | GET | `/player-pr-personal-branding-reputation/statements/:id` | 200 |  |
| 1949 | PATCH | `/player-pr-personal-branding-reputation/statements/:id` | 200 |  |
| 1950 | POST | `/player-pr-personal-branding-reputation/statements/:id/approve` | 200 |  |
| 1951 | POST | `/player-pr-personal-branding-reputation/statements/:id/reject` | 422 | {"error":"Invalid statements status transition","code":"PPR_STATEMENTS_INVALID_TRANSITION","details":{"from":"approved","to":"approved"},"requestId":"b93c5d39-18da-4d4e-b733-78b115b50cac"} |

### player-relations-management

| # | Method | Path | Status | Detail |
|---|---|---|---|---|
| 1958 | GET | `/player-relations-management/agent-communications` | 200 |  |
| 1959 | POST | `/player-relations-management/agent-communications` | 201 |  |
| 1960 | GET | `/player-relations-management/agent-communications/:id` | 200 |  |
| 1961 | PATCH | `/player-relations-management/agent-communications/:id` | 200 |  |
| 1965 | GET | `/player-relations-management/concerns-requests` | 200 |  |
| 1966 | POST | `/player-relations-management/concerns-requests` | 201 |  |
| 1967 | GET | `/player-relations-management/concerns-requests/:id` | 200 |  |
| 1968 | PATCH | `/player-relations-management/concerns-requests/:id` | 200 |  |
| 1972 | GET | `/player-relations-management/contract-discussions` | 200 |  |
| 1973 | POST | `/player-relations-management/contract-discussions` | 201 |  |
| 1974 | GET | `/player-relations-management/contract-discussions/:id` | 200 |  |
| 1975 | PATCH | `/player-relations-management/contract-discussions/:id` | 200 |  |
| 1979 | GET | `/player-relations-management/development-objectives` | 200 |  |
| 1980 | POST | `/player-relations-management/development-objectives` | 201 |  |
| 1981 | GET | `/player-relations-management/development-objectives/:id` | 200 |  |
| 1982 | PATCH | `/player-relations-management/development-objectives/:id` | 200 |  |
| 1986 | GET | `/player-relations-management/exit-interviews` | 200 |  |
| 1987 | POST | `/player-relations-management/exit-interviews` | 201 |  |
| 1988 | GET | `/player-relations-management/exit-interviews/:id` | 200 |  |
| 1989 | PATCH | `/player-relations-management/exit-interviews/:id` | 200 |  |
| 1993 | GET | `/player-relations-management/feedback-sessions` | 200 |  |
| 1994 | POST | `/player-relations-management/feedback-sessions` | 201 |  |
| 1995 | GET | `/player-relations-management/feedback-sessions/:id` | 200 |  |
| 1996 | PATCH | `/player-relations-management/feedback-sessions/:id` | 200 |  |
| 2000 | GET | `/player-relations-management/grievances` | 200 |  |
| 2001 | POST | `/player-relations-management/grievances` | 201 |  |
| 2002 | GET | `/player-relations-management/grievances/:id` | 200 |  |
| 2003 | PATCH | `/player-relations-management/grievances/:id` | 200 |  |
| 2007 | GET | `/player-relations-management/leadership-group` | 200 |  |
| 2008 | POST | `/player-relations-management/leadership-group` | 201 |  |
| 2009 | GET | `/player-relations-management/leadership-group/:id` | 200 |  |
| 2010 | PATCH | `/player-relations-management/leadership-group/:id` | 200 |  |
| 2014 | GET | `/player-relations-management/meetings` | 200 |  |
| 2015 | POST | `/player-relations-management/meetings` | 201 |  |
| 2016 | GET | `/player-relations-management/meetings/:id` | 200 |  |
| 2017 | PATCH | `/player-relations-management/meetings/:id` | 200 |  |
| 2021 | GET | `/player-relations-management/mentoring` | 200 |  |
| 2022 | POST | `/player-relations-management/mentoring` | 201 |  |
| 2023 | GET | `/player-relations-management/mentoring/:id` | 200 |  |
| 2024 | PATCH | `/player-relations-management/mentoring/:id` | 200 |  |
| 2028 | GET | `/player-relations-management/recognitions` | 200 |  |
| 2029 | POST | `/player-relations-management/recognitions` | 201 |  |
| 2030 | GET | `/player-relations-management/recognitions/:id` | 200 |  |
| 2031 | PATCH | `/player-relations-management/recognitions/:id` | 200 |  |
| 2035 | GET | `/player-relations-management/survey-responses` | 200 |  |
| 2036 | POST | `/player-relations-management/survey-responses` | 201 |  |
| 2037 | GET | `/player-relations-management/survey-responses/:id` | 200 |  |
| 2038 | PATCH | `/player-relations-management/survey-responses/:id` | 200 |  |
| 2042 | GET | `/player-relations-management/surveys` | 200 |  |
| 2043 | POST | `/player-relations-management/surveys` | 201 |  |
| 2044 | GET | `/player-relations-management/surveys/:id` | 404 | {"error":"Surveys not found","code":"REL_SURVEYS_NOT_FOUND","details":{"surveysId":"f9baac04-6da0-4ce8-9c31-3ff8f800cee2"},"requestId":"f5481754-32ce-49dc-a818-a9e1bd7564de"} |
| 2045 | PATCH | `/player-relations-management/surveys/:id` | 404 | {"error":"Surveys not found","code":"REL_SURVEYS_NOT_FOUND","details":{"surveysId":"f9baac04-6da0-4ce8-9c31-3ff8f800cee2"},"requestId":"a4ffe21d-aa92-4a81-8c83-ed9a3cc2a7fd"} |

### player-welfare-personal-support

| # | Method | Path | Status | Detail |
|---|---|---|---|---|
| 2052 | GET | `/player-welfare-personal-support/career-development` | 200 |  |
| 2053 | POST | `/player-welfare-personal-support/career-development` | 201 |  |
| 2054 | GET | `/player-welfare-personal-support/career-development/:id` | 200 |  |
| 2055 | PATCH | `/player-welfare-personal-support/career-development/:id` | 200 |  |
| 2059 | GET | `/player-welfare-personal-support/check-ins` | 200 |  |
| 2060 | POST | `/player-welfare-personal-support/check-ins` | 201 |  |
| 2061 | GET | `/player-welfare-personal-support/check-ins/:id` | 200 |  |
| 2062 | PATCH | `/player-welfare-personal-support/check-ins/:id` | 200 |  |
| 2066 | GET | `/player-welfare-personal-support/counselling-appointments` | 200 |  |
| 2067 | POST | `/player-welfare-personal-support/counselling-appointments` | 201 |  |
| 2068 | GET | `/player-welfare-personal-support/counselling-appointments/:id` | 200 |  |
| 2069 | PATCH | `/player-welfare-personal-support/counselling-appointments/:id` | 200 |  |
| 2073 | GET | `/player-welfare-personal-support/family-support` | 200 |  |
| 2074 | POST | `/player-welfare-personal-support/family-support` | 201 |  |
| 2075 | GET | `/player-welfare-personal-support/family-support/:id` | 200 |  |
| 2076 | PATCH | `/player-welfare-personal-support/family-support/:id` | 200 |  |
| 2080 | GET | `/player-welfare-personal-support/financial-education` | 200 |  |
| 2081 | POST | `/player-welfare-personal-support/financial-education` | 201 |  |
| 2082 | GET | `/player-welfare-personal-support/financial-education/:id` | 200 |  |
| 2083 | PATCH | `/player-welfare-personal-support/financial-education/:id` | 200 |  |
| 2087 | GET | `/player-welfare-personal-support/grievances` | 200 |  |
| 2088 | POST | `/player-welfare-personal-support/grievances` | 201 |  |
| 2089 | GET | `/player-welfare-personal-support/grievances/:id` | 200 |  |
| 2090 | PATCH | `/player-welfare-personal-support/grievances/:id` | 200 |  |
| 2094 | GET | `/player-welfare-personal-support/language-support` | 200 |  |
| 2095 | POST | `/player-welfare-personal-support/language-support` | 201 |  |
| 2096 | GET | `/player-welfare-personal-support/language-support/:id` | 200 |  |
| 2097 | PATCH | `/player-welfare-personal-support/language-support/:id` | 200 |  |
| 2101 | GET | `/player-welfare-personal-support/profiles` | 200 |  |
| 2102 | POST | `/player-welfare-personal-support/profiles` | 201 |  |
| 2103 | GET | `/player-welfare-personal-support/profiles/:id` | 200 |  |
| 2104 | PATCH | `/player-welfare-personal-support/profiles/:id` | 200 |  |
| 2108 | GET | `/player-welfare-personal-support/relocation-assistance` | 200 |  |
| 2109 | POST | `/player-welfare-personal-support/relocation-assistance` | 201 |  |
| 2110 | GET | `/player-welfare-personal-support/relocation-assistance/:id` | 200 |  |
| 2111 | PATCH | `/player-welfare-personal-support/relocation-assistance/:id` | 200 |  |
| 2115 | GET | `/player-welfare-personal-support/retirement-transition` | 200 |  |
| 2116 | POST | `/player-welfare-personal-support/retirement-transition` | 201 |  |
| 2117 | GET | `/player-welfare-personal-support/retirement-transition/:id` | 200 |  |
| 2118 | PATCH | `/player-welfare-personal-support/retirement-transition/:id` | 200 |  |
| 2122 | GET | `/player-welfare-personal-support/support-requests` | 200 |  |
| 2123 | POST | `/player-welfare-personal-support/support-requests` | 201 |  |
| 2124 | GET | `/player-welfare-personal-support/support-requests/:id` | 404 | {"error":"SupportRequests not found","code":"WELF_SUPPORT_REQUESTS_NOT_FOUND","details":{"support_requestsId":"c9bfdf91-dbe2-4713-a1ec-7699f172bf85"},"requestId":"136a1752-41ff-42ac-91d8-df4e31e1eb20"} |
| 2125 | PATCH | `/player-welfare-personal-support/support-requests/:id` | 404 | {"error":"SupportRequests not found","code":"WELF_SUPPORT_REQUESTS_NOT_FOUND","details":{"support_requestsId":"c9bfdf91-dbe2-4713-a1ec-7699f172bf85"},"requestId":"c88d05fe-9f62-4b0c-9f49-ade3c648e5d7"} |
| 2129 | GET | `/player-welfare-personal-support/workload-concerns` | 200 |  |
| 2130 | POST | `/player-welfare-personal-support/workload-concerns` | 201 |  |
| 2131 | GET | `/player-welfare-personal-support/workload-concerns/:id` | 200 |  |
| 2132 | PATCH | `/player-welfare-personal-support/workload-concerns/:id` | 200 |  |

### recruitment-scouting-talent-identification

| # | Method | Path | Status | Detail |
|---|---|---|---|---|
| 2139 | GET | `/recruitment-scouting-talent-identification/approvals` | 200 |  |
| 2140 | POST | `/recruitment-scouting-talent-identification/approvals` | 201 |  |
| 2141 | GET | `/recruitment-scouting-talent-identification/approvals/:id` | 200 |  |
| 2142 | PATCH | `/recruitment-scouting-talent-identification/approvals/:id` | 200 |  |
| 2143 | POST | `/recruitment-scouting-talent-identification/approvals/:id/approve` | 200 |  |
| 2144 | POST | `/recruitment-scouting-talent-identification/approvals/:id/reject` | 200 |  |
| 2148 | GET | `/recruitment-scouting-talent-identification/due-diligence` | 200 |  |
| 2149 | POST | `/recruitment-scouting-talent-identification/due-diligence` | 201 |  |
| 2150 | GET | `/recruitment-scouting-talent-identification/due-diligence/:id` | 200 |  |
| 2151 | PATCH | `/recruitment-scouting-talent-identification/due-diligence/:id` | 200 |  |
| 2155 | GET | `/recruitment-scouting-talent-identification/medical-requests` | 200 |  |
| 2156 | POST | `/recruitment-scouting-talent-identification/medical-requests` | 201 |  |
| 2157 | GET | `/recruitment-scouting-talent-identification/medical-requests/:id` | 200 |  |
| 2158 | PATCH | `/recruitment-scouting-talent-identification/medical-requests/:id` | 200 |  |
| 2162 | GET | `/recruitment-scouting-talent-identification/meetings` | 200 |  |
| 2163 | POST | `/recruitment-scouting-talent-identification/meetings` | 201 |  |
| 2164 | GET | `/recruitment-scouting-talent-identification/meetings/:id` | 200 |  |
| 2165 | PATCH | `/recruitment-scouting-talent-identification/meetings/:id` | 200 |  |
| 2169 | GET | `/recruitment-scouting-talent-identification/reports` | 200 |  |
| 2170 | POST | `/recruitment-scouting-talent-identification/reports` | 201 |  |
| 2171 | GET | `/recruitment-scouting-talent-identification/reports/:id` | 200 |  |
| 2172 | PATCH | `/recruitment-scouting-talent-identification/reports/:id` | 200 |  |
| 2176 | GET | `/recruitment-scouting-talent-identification/scouting-assignments` | 200 |  |
| 2177 | POST | `/recruitment-scouting-talent-identification/scouting-assignments` | 201 |  |
| 2178 | GET | `/recruitment-scouting-talent-identification/scouting-assignments/:id` | 200 |  |
| 2179 | PATCH | `/recruitment-scouting-talent-identification/scouting-assignments/:id` | 200 |  |
| 2180 | POST | `/recruitment-scouting-talent-identification/scouting-assignments/:id/complete` | 200 |  |
| 2184 | GET | `/recruitment-scouting-talent-identification/scouting-reports` | 200 |  |
| 2185 | POST | `/recruitment-scouting-talent-identification/scouting-reports` | 201 |  |
| 2186 | GET | `/recruitment-scouting-talent-identification/scouting-reports/:id` | 404 | {"error":"ScoutingReports not found","code":"RECRUIT_SCOUTING_REPORTS_NOT_FOUND","details":{"scouting_reportsId":"952c67c1-ba92-4d3f-b312-c2f4036a5319"},"requestId":"fef5bc67-0924-4b51-80bb-e189769ae226"} |
| 2187 | PATCH | `/recruitment-scouting-talent-identification/scouting-reports/:id` | 404 | {"error":"ScoutingReports not found","code":"RECRUIT_SCOUTING_REPORTS_NOT_FOUND","details":{"scouting_reportsId":"952c67c1-ba92-4d3f-b312-c2f4036a5319"},"requestId":"f17a242c-9f3b-4eb3-9904-f7c2729aed27"} |
| 2188 | POST | `/recruitment-scouting-talent-identification/scouting-reports/:id/submit` | 404 | {"error":"ScoutingReports not found","code":"RECRUIT_SCOUTING_REPORTS_NOT_FOUND","details":{"scouting_reportsId":"952c67c1-ba92-4d3f-b312-c2f4036a5319"},"requestId":"c291322a-8e12-45fa-be33-61bbb553d812"} |
| 2192 | GET | `/recruitment-scouting-talent-identification/shortlists` | 200 |  |
| 2193 | POST | `/recruitment-scouting-talent-identification/shortlists` | 201 |  |
| 2194 | GET | `/recruitment-scouting-talent-identification/shortlists/:id` | 200 |  |
| 2195 | PATCH | `/recruitment-scouting-talent-identification/shortlists/:id` | 200 |  |
| 2199 | GET | `/recruitment-scouting-talent-identification/targets` | 200 |  |
| 2200 | POST | `/recruitment-scouting-talent-identification/targets` | 201 |  |
| 2201 | GET | `/recruitment-scouting-talent-identification/targets/:id` | 200 |  |
| 2202 | PATCH | `/recruitment-scouting-talent-identification/targets/:id` | 200 |  |
| 2206 | GET | `/recruitment-scouting-talent-identification/trials` | 200 |  |
| 2207 | POST | `/recruitment-scouting-talent-identification/trials` | 201 |  |
| 2208 | GET | `/recruitment-scouting-talent-identification/trials/:id` | 200 |  |
| 2209 | PATCH | `/recruitment-scouting-talent-identification/trials/:id` | 200 |  |

### season-planning-long-term-strategy

| # | Method | Path | Status | Detail |
|---|---|---|---|---|
| 2216 | GET | `/season-planning-long-term-strategy/budget-plans` | 200 |  |
| 2217 | POST | `/season-planning-long-term-strategy/budget-plans` | 201 |  |
| 2218 | GET | `/season-planning-long-term-strategy/budget-plans/:id` | 200 |  |
| 2219 | PATCH | `/season-planning-long-term-strategy/budget-plans/:id` | 200 |  |
| 2220 | POST | `/season-planning-long-term-strategy/budget-plans/:id/approve` | 200 |  |
| 2224 | GET | `/season-planning-long-term-strategy/calendar-entries` | 200 |  |
| 2225 | POST | `/season-planning-long-term-strategy/calendar-entries` | 201 |  |
| 2226 | GET | `/season-planning-long-term-strategy/calendar-entries/:id` | 200 |  |
| 2227 | PATCH | `/season-planning-long-term-strategy/calendar-entries/:id` | 200 |  |
| 2231 | GET | `/season-planning-long-term-strategy/initiatives` | 200 |  |
| 2232 | POST | `/season-planning-long-term-strategy/initiatives` | 201 |  |
| 2233 | GET | `/season-planning-long-term-strategy/initiatives/:id` | 200 |  |
| 2234 | PATCH | `/season-planning-long-term-strategy/initiatives/:id` | 200 |  |
| 2238 | GET | `/season-planning-long-term-strategy/objectives` | 200 |  |
| 2239 | POST | `/season-planning-long-term-strategy/objectives` | 201 |  |
| 2240 | GET | `/season-planning-long-term-strategy/objectives/:id` | 200 |  |
| 2241 | PATCH | `/season-planning-long-term-strategy/objectives/:id` | 200 |  |
| 2242 | POST | `/season-planning-long-term-strategy/objectives/:id/approve` | 200 |  |
| 2246 | GET | `/season-planning-long-term-strategy/reviews` | 200 |  |
| 2247 | POST | `/season-planning-long-term-strategy/reviews` | 201 |  |
| 2248 | GET | `/season-planning-long-term-strategy/reviews/:id` | 200 |  |
| 2249 | PATCH | `/season-planning-long-term-strategy/reviews/:id` | 200 |  |
| 2250 | POST | `/season-planning-long-term-strategy/reviews/:id/complete` | 200 |  |
| 2254 | GET | `/season-planning-long-term-strategy/seasons` | 200 |  |
| 2255 | POST | `/season-planning-long-term-strategy/seasons` | 201 |  |
| 2256 | GET | `/season-planning-long-term-strategy/seasons/:id` | 200 |  |
| 2257 | PATCH | `/season-planning-long-term-strategy/seasons/:id` | 200 |  |
| 2261 | GET | `/season-planning-long-term-strategy/squad-plans` | 200 |  |
| 2262 | POST | `/season-planning-long-term-strategy/squad-plans` | 201 |  |
| 2263 | GET | `/season-planning-long-term-strategy/squad-plans/:id` | 200 |  |
| 2264 | PATCH | `/season-planning-long-term-strategy/squad-plans/:id` | 200 |  |
| 2265 | POST | `/season-planning-long-term-strategy/squad-plans/:id/approve` | 200 |  |

### security-safety-risk-management

| # | Method | Path | Status | Detail |
|---|---|---|---|---|
| 2272 | GET | `/security-safety-risk-management/access-passes` | 200 |  |
| 2273 | POST | `/security-safety-risk-management/access-passes` | 201 |  |
| 2274 | GET | `/security-safety-risk-management/access-passes/:id` | 200 |  |
| 2275 | PATCH | `/security-safety-risk-management/access-passes/:id` | 200 |  |
| 2276 | POST | `/security-safety-risk-management/access-passes/:id/approve` | 200 |  |
| 2280 | GET | `/security-safety-risk-management/incidents` | 200 |  |
| 2281 | POST | `/security-safety-risk-management/incidents` | 201 |  |
| 2282 | GET | `/security-safety-risk-management/incidents/:id` | 200 |  |
| 2283 | PATCH | `/security-safety-risk-management/incidents/:id` | 200 |  |
| 2284 | POST | `/security-safety-risk-management/incidents/:id/resolve` | 200 |  |
| 2288 | GET | `/security-safety-risk-management/inspections` | 200 |  |
| 2289 | POST | `/security-safety-risk-management/inspections` | 201 |  |
| 2290 | GET | `/security-safety-risk-management/inspections/:id` | 200 |  |
| 2291 | PATCH | `/security-safety-risk-management/inspections/:id` | 200 |  |
| 2295 | GET | `/security-safety-risk-management/procedures` | 200 |  |
| 2296 | POST | `/security-safety-risk-management/procedures` | 201 |  |
| 2297 | GET | `/security-safety-risk-management/procedures/:id` | 200 |  |
| 2298 | PATCH | `/security-safety-risk-management/procedures/:id` | 200 |  |
| 2299 | POST | `/security-safety-risk-management/procedures/:id/approve` | 200 |  |
| 2303 | GET | `/security-safety-risk-management/risks` | 200 |  |
| 2304 | POST | `/security-safety-risk-management/risks` | 201 |  |
| 2305 | GET | `/security-safety-risk-management/risks/:id` | 200 |  |
| 2306 | PATCH | `/security-safety-risk-management/risks/:id` | 200 |  |
| 2310 | GET | `/security-safety-risk-management/security-plans` | 200 |  |
| 2311 | POST | `/security-safety-risk-management/security-plans` | 201 |  |
| 2312 | GET | `/security-safety-risk-management/security-plans/:id` | 200 |  |
| 2313 | PATCH | `/security-safety-risk-management/security-plans/:id` | 200 |  |
| 2314 | POST | `/security-safety-risk-management/security-plans/:id/approve` | 200 |  |
| 2318 | GET | `/security-safety-risk-management/visitors` | 200 |  |
| 2319 | POST | `/security-safety-risk-management/visitors` | 201 |  |
| 2320 | GET | `/security-safety-risk-management/visitors/:id` | 200 |  |
| 2321 | PATCH | `/security-safety-risk-management/visitors/:id` | 200 |  |

### squad-player-coordination

| # | Method | Path | Status | Detail |
|---|---|---|---|---|
| 2328 | GET | `/squad-player-coordination/availability` | 200 |  |
| 2329 | POST | `/squad-player-coordination/availability` | 400 | {"error":"Unknown availability status: demo availabilityStatus","code":"SQUAD_VALIDATION_ERROR","requestId":"c7aaa842-0105-42d4-9758-4a643e7d36b9"} |
| 2330 | GET | `/squad-player-coordination/availability/:id` | 404 | {"error":"Availability record not found","code":"SQUAD_AVAILABILITY_NOT_FOUND","details":{"availabilityId":"6cb2690d-8afe-4d37-a18f-6a9f61c55711"},"requestId":"88ecbcb7-207d-4e43-b064-55710e6eb3b4"} |
| 2331 | PATCH | `/squad-player-coordination/availability/:id` | 404 | {"error":"Availability record not found","code":"SQUAD_AVAILABILITY_NOT_FOUND","details":{"availabilityId":"6cb2690d-8afe-4d37-a18f-6a9f61c55711"},"requestId":"5ea274a4-15ea-4101-963a-bbcebe063be5"} |
| 2335 | GET | `/squad-player-coordination/calendars` | 200 |  |
| 2336 | POST | `/squad-player-coordination/calendars` | 404 | {"error":"Player not found","code":"SQUAD_CALENDAR_PLAYER_NOT_FOUND","details":{"playerId":"a9c52118-0d06-4891-bead-80b39ee3247e"},"requestId":"9d4e762e-d773-484d-ba8a-23e497d5104f"} |
| 2337 | GET | `/squad-player-coordination/calendars/:id` | 404 | {"error":"Calendar entry not found","code":"SQUAD_CALENDAR_NOT_FOUND","details":{"entryId":"6cb2690d-8afe-4d37-a18f-6a9f61c55711"},"requestId":"651deca1-c67e-4e33-aaed-5847f74063eb"} |
| 2338 | PATCH | `/squad-player-coordination/calendars/:id` | 404 | {"error":"Calendar entry not found","code":"SQUAD_CALENDAR_NOT_FOUND","details":{"entryId":"6cb2690d-8afe-4d37-a18f-6a9f61c55711"},"requestId":"d0b9675e-31de-4916-aa76-c7476872d578"} |
| 2342 | GET | `/squad-player-coordination/emergency-contacts` | 200 |  |
| 2343 | POST | `/squad-player-coordination/emergency-contacts` | 404 | {"error":"Player not found","code":"SQUAD_EMERGENCY_CONTACT_PLAYER_NOT_FOUND","details":{"playerId":"a9c52118-0d06-4891-bead-80b39ee3247e"},"requestId":"18453989-1b0e-4770-84f7-de0feefd8173"} |
| 2344 | GET | `/squad-player-coordination/emergency-contacts/:id` | 404 | {"error":"Emergency contact not found","code":"SQUAD_EMERGENCY_CONTACT_NOT_FOUND","details":{"contactId":"6cb2690d-8afe-4d37-a18f-6a9f61c55711"},"requestId":"c2c7b033-b5bd-4468-a66c-8503b1ffc457"} |
| 2345 | PATCH | `/squad-player-coordination/emergency-contacts/:id` | 404 | {"error":"Emergency contact not found","code":"SQUAD_EMERGENCY_CONTACT_NOT_FOUND","details":{"contactId":"6cb2690d-8afe-4d37-a18f-6a9f61c55711"},"requestId":"36c37a72-baee-40a9-a580-8d24136b7316"} |
| 2349 | GET | `/squad-player-coordination/memberships` | 200 |  |
| 2350 | POST | `/squad-player-coordination/memberships` | 404 | {"error":"Squad not found","code":"SQUAD_NOT_FOUND","details":{"squadId":"6cb2690d-8afe-4d37-a18f-6a9f61c55711"},"requestId":"e2f1514d-613d-47e9-bc80-2135a06a0d25"} |
| 2351 | GET | `/squad-player-coordination/memberships/:id` | 200 |  |
| 2352 | PATCH | `/squad-player-coordination/memberships/:id` | 200 |  |
| 2356 | GET | `/squad-player-coordination/onboarding-tasks` | 200 |  |
| 2357 | POST | `/squad-player-coordination/onboarding-tasks` | 404 | {"error":"Player not found","code":"SQUAD_ONBOARDING_TASK_PLAYER_NOT_FOUND","details":{"playerId":"6cb2690d-8afe-4d37-a18f-6a9f61c55711"},"requestId":"a688c6d1-bfa8-40d7-a8c6-c3e3d713ad7b"} |
| 2358 | GET | `/squad-player-coordination/onboarding-tasks/:id` | 404 | {"error":"Onboarding task not found","code":"SQUAD_ONBOARDING_TASK_NOT_FOUND","details":{"taskId":"6cb2690d-8afe-4d37-a18f-6a9f61c55711"},"requestId":"81acba65-5006-4695-8bd2-eb55efa74324"} |
| 2359 | PATCH | `/squad-player-coordination/onboarding-tasks/:id` | 404 | {"error":"Onboarding task not found","code":"SQUAD_ONBOARDING_TASK_NOT_FOUND","details":{"taskId":"6cb2690d-8afe-4d37-a18f-6a9f61c55711"},"requestId":"1d091ac6-ac36-4902-af7c-960e0136d860"} |
| 2363 | GET | `/squad-player-coordination/players` | 200 |  |
| 2364 | POST | `/squad-player-coordination/players` | 201 |  |
| 2365 | GET | `/squad-player-coordination/players/:id` | 200 |  |
| 2366 | PATCH | `/squad-player-coordination/players/:id` | 200 |  |
| 2370 | GET | `/squad-player-coordination/selections` | 200 |  |
| 2371 | POST | `/squad-player-coordination/selections` | 201 |  |
| 2372 | GET | `/squad-player-coordination/selections/:id` | 200 |  |
| 2373 | PATCH | `/squad-player-coordination/selections/:id` | 200 |  |
| 2374 | POST | `/squad-player-coordination/selections/:id/approve` | 200 |  |
| 2375 | POST | `/squad-player-coordination/selections/:id/reject` | 422 | {"error":"Invalid selection status transition","code":"SQUAD_SELECTION_INVALID_STATUS","details":{"from":"confirmed","to":"rejected"},"requestId":"a8853aea-1736-44fb-9390-c606b36b2c08"} |
| 2379 | GET | `/squad-player-coordination/squads` | 200 |  |
| 2380 | POST | `/squad-player-coordination/squads` | 409 | {"error":"A squad with this name already exists for the season","code":"SQUAD_DUPLICATE","details":{"name":"demo name","season":"demo season"},"requestId":"46e4c773-c673-47f6-9694-dcf32bb0d19b"} |
| 2381 | GET | `/squad-player-coordination/squads/:id` | 200 |  |
| 2382 | PATCH | `/squad-player-coordination/squads/:id` | 200 |  |

### staff-management-human-resources

| # | Method | Path | Status | Detail |
|---|---|---|---|---|
| 2389 | GET | `/staff-management-human-resources/contracts` | 200 |  |
| 2390 | POST | `/staff-management-human-resources/contracts` | 201 |  |
| 2391 | GET | `/staff-management-human-resources/contracts/:id` | 200 |  |
| 2392 | PATCH | `/staff-management-human-resources/contracts/:id` | 200 |  |
| 2396 | GET | `/staff-management-human-resources/department-transfers` | 200 |  |
| 2397 | POST | `/staff-management-human-resources/department-transfers` | 201 |  |
| 2398 | GET | `/staff-management-human-resources/department-transfers/:id` | 200 |  |
| 2399 | PATCH | `/staff-management-human-resources/department-transfers/:id` | 200 |  |
| 2400 | POST | `/staff-management-human-resources/department-transfers/:id/approve` | 200 |  |
| 2401 | POST | `/staff-management-human-resources/department-transfers/:id/reject` | 200 |  |
| 2405 | GET | `/staff-management-human-resources/disciplinary-cases` | 200 |  |
| 2406 | POST | `/staff-management-human-resources/disciplinary-cases` | 201 |  |
| 2407 | GET | `/staff-management-human-resources/disciplinary-cases/:id` | 200 |  |
| 2408 | PATCH | `/staff-management-human-resources/disciplinary-cases/:id` | 200 |  |
| 2412 | GET | `/staff-management-human-resources/documents` | 200 |  |
| 2413 | POST | `/staff-management-human-resources/documents` | 201 |  |
| 2414 | GET | `/staff-management-human-resources/documents/:id` | 200 |  |
| 2415 | PATCH | `/staff-management-human-resources/documents/:id` | 200 |  |
| 2419 | GET | `/staff-management-human-resources/feedback` | 200 |  |
| 2420 | POST | `/staff-management-human-resources/feedback` | 201 |  |
| 2421 | GET | `/staff-management-human-resources/feedback/:id` | 200 |  |
| 2422 | PATCH | `/staff-management-human-resources/feedback/:id` | 200 |  |
| 2426 | GET | `/staff-management-human-resources/grievances` | 200 |  |
| 2427 | POST | `/staff-management-human-resources/grievances` | 201 |  |
| 2428 | GET | `/staff-management-human-resources/grievances/:id` | 200 |  |
| 2429 | PATCH | `/staff-management-human-resources/grievances/:id` | 200 |  |
| 2433 | GET | `/staff-management-human-resources/leave-requests` | 200 |  |
| 2434 | POST | `/staff-management-human-resources/leave-requests` | 201 |  |
| 2435 | GET | `/staff-management-human-resources/leave-requests/:id` | 200 |  |
| 2436 | PATCH | `/staff-management-human-resources/leave-requests/:id` | 200 |  |
| 2437 | POST | `/staff-management-human-resources/leave-requests/:id/approve` | 200 |  |
| 2438 | POST | `/staff-management-human-resources/leave-requests/:id/reject` | 200 |  |
| 2442 | GET | `/staff-management-human-resources/offboarding-tasks` | 200 |  |
| 2443 | POST | `/staff-management-human-resources/offboarding-tasks` | 201 |  |
| 2444 | GET | `/staff-management-human-resources/offboarding-tasks/:id` | 200 |  |
| 2445 | PATCH | `/staff-management-human-resources/offboarding-tasks/:id` | 200 |  |
| 2449 | GET | `/staff-management-human-resources/onboarding-tasks` | 200 |  |
| 2450 | POST | `/staff-management-human-resources/onboarding-tasks` | 201 |  |
| 2451 | GET | `/staff-management-human-resources/onboarding-tasks/:id` | 200 |  |
| 2452 | PATCH | `/staff-management-human-resources/onboarding-tasks/:id` | 200 |  |
| 2456 | GET | `/staff-management-human-resources/performance-reviews` | 200 |  |
| 2457 | POST | `/staff-management-human-resources/performance-reviews` | 201 |  |
| 2458 | GET | `/staff-management-human-resources/performance-reviews/:id` | 200 |  |
| 2459 | PATCH | `/staff-management-human-resources/performance-reviews/:id` | 200 |  |
| 2463 | GET | `/staff-management-human-resources/shifts` | 200 |  |
| 2464 | POST | `/staff-management-human-resources/shifts` | 201 |  |
| 2465 | GET | `/staff-management-human-resources/shifts/:id` | 200 |  |
| 2466 | PATCH | `/staff-management-human-resources/shifts/:id` | 200 |  |
| 2470 | GET | `/staff-management-human-resources/staff` | 200 |  |
| 2471 | POST | `/staff-management-human-resources/staff` | 201 |  |
| 2472 | GET | `/staff-management-human-resources/staff/:id` | 200 |  |
| 2473 | PATCH | `/staff-management-human-resources/staff/:id` | 200 |  |
| 2477 | GET | `/staff-management-human-resources/training-records` | 200 |  |
| 2478 | POST | `/staff-management-human-resources/training-records` | 201 |  |
| 2479 | GET | `/staff-management-human-resources/training-records/:id` | 200 |  |
| 2480 | PATCH | `/staff-management-human-resources/training-records/:id` | 200 |  |

### suspension-player-eligibility-management

| # | Method | Path | Status | Detail |
|---|---|---|---|---|
| 2487 | GET | `/suspension-player-eligibility-management/appeals` | 200 |  |
| 2488 | POST | `/suspension-player-eligibility-management/appeals` | 404 | {"error":"Suspension not found","code":"ELIG_SUSPENSION_NOT_FOUND","details":{"suspensionId":"dfd1a166-40fe-46f6-8aeb-debe22499e85"},"requestId":"f1bcb1aa-bc1f-4b29-bbda-2df23f272ece"} |
| 2489 | GET | `/suspension-player-eligibility-management/appeals/:id` | 200 |  |
| 2490 | PATCH | `/suspension-player-eligibility-management/appeals/:id` | 200 |  |
| 2494 | GET | `/suspension-player-eligibility-management/card-events` | 200 |  |
| 2495 | POST | `/suspension-player-eligibility-management/card-events` | 400 | {"error":"Unknown card type: demo cardType","code":"ELIG_VALIDATION_ERROR","requestId":"32580476-a502-4306-9421-144e84886588"} |
| 2496 | GET | `/suspension-player-eligibility-management/card-events/:id` | 200 |  |
| 2497 | PATCH | `/suspension-player-eligibility-management/card-events/:id` | 200 |  |
| 2501 | GET | `/suspension-player-eligibility-management/eligibility-checks` | 200 |  |
| 2502 | POST | `/suspension-player-eligibility-management/eligibility-checks` | 201 |  |
| 2503 | GET | `/suspension-player-eligibility-management/eligibility-checks/:id` | 200 |  |
| 2504 | PATCH | `/suspension-player-eligibility-management/eligibility-checks/:id` | 200 |  |
| 2508 | GET | `/suspension-player-eligibility-management/internal-restrictions` | 200 |  |
| 2509 | POST | `/suspension-player-eligibility-management/internal-restrictions` | 201 |  |
| 2510 | GET | `/suspension-player-eligibility-management/internal-restrictions/:id` | 200 |  |
| 2511 | PATCH | `/suspension-player-eligibility-management/internal-restrictions/:id` | 200 |  |
| 2512 | POST | `/suspension-player-eligibility-management/internal-restrictions/:id/approve` | 200 |  |
| 2513 | POST | `/suspension-player-eligibility-management/internal-restrictions/:id/reject` | 422 | {"error":"Invalid internal restriction status transition","code":"ELIG_INTERNAL_RESTRICTION_INVALID_TRANSITION","details":{"from":"approved","to":"rejected"},"requestId":"fef828a0-0fda-488b-8fcf-3e379aea3724"} |
| 2517 | GET | `/suspension-player-eligibility-management/reports` | 200 |  |
| 2518 | POST | `/suspension-player-eligibility-management/reports` | 201 |  |
| 2519 | GET | `/suspension-player-eligibility-management/reports/:id` | 200 |  |
| 2520 | PATCH | `/suspension-player-eligibility-management/reports/:id` | 200 |  |
| 2524 | GET | `/suspension-player-eligibility-management/squad-alerts` | 200 |  |
| 2525 | POST | `/suspension-player-eligibility-management/squad-alerts` | 409 | {"error":"An open squad alert already exists for this fixture and player","code":"ELIG_SQUAD_ALERT_DUPLICATE","details":{"fixtureId":"dfd1a166-40fe-46f6-8aeb-debe22499e85","playerId":"dfd1a166-40fe-46f6-8aeb-debe22499e85 |
| 2526 | GET | `/suspension-player-eligibility-management/squad-alerts/:id` | 200 |  |
| 2527 | PATCH | `/suspension-player-eligibility-management/squad-alerts/:id` | 200 |  |
| 2531 | GET | `/suspension-player-eligibility-management/suspension-matches` | 200 |  |
| 2532 | POST | `/suspension-player-eligibility-management/suspension-matches` | 404 | {"error":"Suspension not found","code":"ELIG_SUSPENSION_NOT_FOUND","details":{"suspensionId":"42dab1ca-03e7-4157-a876-1e77b8692e0a"},"requestId":"37e09a35-988d-45b0-a23f-a2172787db1e"} |
| 2533 | GET | `/suspension-player-eligibility-management/suspension-matches/:id` | 200 |  |
| 2534 | PATCH | `/suspension-player-eligibility-management/suspension-matches/:id` | 200 |  |
| 2538 | GET | `/suspension-player-eligibility-management/suspensions` | 200 |  |
| 2539 | POST | `/suspension-player-eligibility-management/suspensions` | 201 |  |
| 2540 | GET | `/suspension-player-eligibility-management/suspensions/:id` | 404 | {"error":"Suspension not found","code":"ELIG_SUSPENSION_NOT_FOUND","details":{"suspensionId":"42dab1ca-03e7-4157-a876-1e77b8692e0a"},"requestId":"a3d6b010-5b0a-4928-85c2-c5658246e7b8"} |
| 2541 | PATCH | `/suspension-player-eligibility-management/suspensions/:id` | 404 | {"error":"Suspension not found","code":"ELIG_SUSPENSION_NOT_FOUND","details":{"suspensionId":"42dab1ca-03e7-4157-a876-1e77b8692e0a"},"requestId":"8e5aab6d-e667-410f-a4f3-a7c39ab04c34"} |
| 2545 | GET | `/suspension-player-eligibility-management/threshold-rules` | 200 |  |
| 2546 | POST | `/suspension-player-eligibility-management/threshold-rules` | 409 | {"error":"An active threshold rule already exists for this competition version","code":"ELIG_THRESHOLD_RULE_VERSION_CONFLICT","details":{"competition":"demo competition","ruleVersion":"demo ruleVersion"},"requestId":"6dc |
| 2547 | GET | `/suspension-player-eligibility-management/threshold-rules/:id` | 200 |  |
| 2548 | PATCH | `/suspension-player-eligibility-management/threshold-rules/:id` | 422 | {"error":"Invalid threshold rule status transition","code":"ELIG_THRESHOLD_RULE_INVALID_TRANSITION","details":{"reason":"Threshold rule is active"},"requestId":"fad89941-0a83-4110-a057-5c68be65662c"} |
| 2549 | POST | `/suspension-player-eligibility-management/threshold-rules/:id/approve` | 422 | {"error":"Invalid threshold rule status transition","code":"ELIG_THRESHOLD_RULE_INVALID_TRANSITION","details":{"from":"active","to":"active"},"requestId":"aa96008d-1365-49e5-8542-21425b642d7c"} |
| 2550 | POST | `/suspension-player-eligibility-management/threshold-rules/:id/reject` | 422 | {"error":"Invalid threshold rule status transition","code":"ELIG_THRESHOLD_RULE_INVALID_TRANSITION","details":{"from":"active","to":"rejected"},"requestId":"0d786789-7770-48ee-9977-a0511d9961d4"} |

### tactical-strategy-decision-management

| # | Method | Path | Status | Detail |
|---|---|---|---|---|
| 2557 | GET | `/tactical-strategy-decision-management/decision-options` | 200 |  |
| 2558 | POST | `/tactical-strategy-decision-management/decision-options` | 404 | {"error":"Decision not found","code":"TACT_DECISION_NOT_FOUND","details":{"decisionId":"a9c52118-0d06-4891-bead-80b39ee3247e"},"requestId":"8bf0a88d-dcf8-472a-a1b9-b750593b4d3e"} |
| 2559 | GET | `/tactical-strategy-decision-management/decision-options/:id` | 404 | {"error":"Decision option not found","code":"TACT_DECISION_OPTION_NOT_FOUND","details":{"optionId":"79e66e0b-97e3-4fec-b65b-b0e0294a573e"},"requestId":"2cffb9e1-a2df-4310-9d60-826684b0339a"} |
| 2560 | PATCH | `/tactical-strategy-decision-management/decision-options/:id` | 404 | {"error":"Decision option not found","code":"TACT_DECISION_OPTION_NOT_FOUND","details":{"optionId":"79e66e0b-97e3-4fec-b65b-b0e0294a573e"},"requestId":"a7ca9fb5-78d4-434e-a0f4-4aa6de035cd4"} |
| 2564 | GET | `/tactical-strategy-decision-management/decisions` | 200 |  |
| 2565 | POST | `/tactical-strategy-decision-management/decisions` | 201 |  |
| 2566 | GET | `/tactical-strategy-decision-management/decisions/:id` | 200 |  |
| 2567 | PATCH | `/tactical-strategy-decision-management/decisions/:id` | 200 |  |
| 2568 | POST | `/tactical-strategy-decision-management/decisions/:id/approve` | 200 |  |
| 2569 | POST | `/tactical-strategy-decision-management/decisions/:id/reject` | 422 | {"error":"Invalid decision status transition","code":"TACT_DECISION_INVALID_TRANSITION","details":{"from":"approved","to":"rejected"},"requestId":"c0dfa4d7-32c2-4afe-9a1f-88cd9afd3851"} |
| 2573 | GET | `/tactical-strategy-decision-management/formations` | 200 |  |
| 2574 | POST | `/tactical-strategy-decision-management/formations` | 201 |  |
| 2575 | GET | `/tactical-strategy-decision-management/formations/:id` | 200 |  |
| 2576 | PATCH | `/tactical-strategy-decision-management/formations/:id` | 200 |  |
| 2580 | GET | `/tactical-strategy-decision-management/game-plans` | 200 |  |
| 2581 | POST | `/tactical-strategy-decision-management/game-plans` | 201 |  |
| 2582 | GET | `/tactical-strategy-decision-management/game-plans/:id` | 200 |  |
| 2583 | PATCH | `/tactical-strategy-decision-management/game-plans/:id` | 200 |  |
| 2584 | POST | `/tactical-strategy-decision-management/game-plans/:id/approve` | 200 |  |
| 2585 | POST | `/tactical-strategy-decision-management/game-plans/:id/reject` | 200 |  |
| 2589 | GET | `/tactical-strategy-decision-management/lineups` | 200 |  |
| 2590 | POST | `/tactical-strategy-decision-management/lineups` | 404 | {"error":"Game plan not found","code":"TACT_GAME_PLAN_NOT_FOUND","details":{"gamePlanId":"79e66e0b-97e3-4fec-b65b-b0e0294a573e"},"requestId":"8e1f165e-25a8-4e7c-9d38-f08d2f97665c"} |
| 2591 | GET | `/tactical-strategy-decision-management/lineups/:id` | 404 | {"error":"Lineup not found","code":"TACT_LINEUP_NOT_FOUND","details":{"lineupId":"79e66e0b-97e3-4fec-b65b-b0e0294a573e"},"requestId":"6968774e-5241-448a-8fa4-8c48570a52ad"} |
| 2592 | PATCH | `/tactical-strategy-decision-management/lineups/:id` | 404 | {"error":"Lineup not found","code":"TACT_LINEUP_NOT_FOUND","details":{"lineupId":"79e66e0b-97e3-4fec-b65b-b0e0294a573e"},"requestId":"30c0e086-02c8-44ab-8280-f853b02bd20e"} |
| 2593 | POST | `/tactical-strategy-decision-management/lineups/:id/approve` | 404 | {"error":"Lineup not found","code":"TACT_LINEUP_NOT_FOUND","details":{"lineupId":"79e66e0b-97e3-4fec-b65b-b0e0294a573e"},"requestId":"515e6071-ab56-4f52-b911-f95393755d6e"} |
| 2594 | POST | `/tactical-strategy-decision-management/lineups/:id/reject` | 404 | {"error":"Lineup not found","code":"TACT_LINEUP_NOT_FOUND","details":{"lineupId":"79e66e0b-97e3-4fec-b65b-b0e0294a573e"},"requestId":"0bb7fd54-4bb5-47d4-bfc3-22c54ddf341d"} |
| 2598 | GET | `/tactical-strategy-decision-management/opposition-analyses` | 200 |  |
| 2599 | POST | `/tactical-strategy-decision-management/opposition-analyses` | 201 |  |
| 2600 | GET | `/tactical-strategy-decision-management/opposition-analyses/:id` | 200 |  |
| 2601 | PATCH | `/tactical-strategy-decision-management/opposition-analyses/:id` | 200 |  |
| 2605 | GET | `/tactical-strategy-decision-management/player-roles` | 200 |  |
| 2606 | POST | `/tactical-strategy-decision-management/player-roles` | 404 | {"error":"Game plan not found","code":"TACT_GAME_PLAN_NOT_FOUND","details":{"gamePlanId":"79e66e0b-97e3-4fec-b65b-b0e0294a573e"},"requestId":"c85d745a-6265-4591-b433-d21fda553e50"} |
| 2607 | GET | `/tactical-strategy-decision-management/player-roles/:id` | 404 | {"error":"Player role not found","code":"TACT_PLAYER_ROLE_NOT_FOUND","details":{"roleId":"79e66e0b-97e3-4fec-b65b-b0e0294a573e"},"requestId":"263624dc-a0ab-41f2-bcbc-ac046e2f43fb"} |
| 2608 | PATCH | `/tactical-strategy-decision-management/player-roles/:id` | 404 | {"error":"Player role not found","code":"TACT_PLAYER_ROLE_NOT_FOUND","details":{"roleId":"79e66e0b-97e3-4fec-b65b-b0e0294a573e"},"requestId":"fd6b303f-5203-4692-b7a8-a9dac3d9c586"} |
| 2612 | GET | `/tactical-strategy-decision-management/set-pieces` | 200 |  |
| 2613 | POST | `/tactical-strategy-decision-management/set-pieces` | 201 |  |
| 2614 | GET | `/tactical-strategy-decision-management/set-pieces/:id` | 200 |  |
| 2615 | PATCH | `/tactical-strategy-decision-management/set-pieces/:id` | 200 |  |
| 2619 | GET | `/tactical-strategy-decision-management/video-sessions` | 200 |  |
| 2620 | POST | `/tactical-strategy-decision-management/video-sessions` | 201 |  |
| 2621 | GET | `/tactical-strategy-decision-management/video-sessions/:id` | 200 |  |
| 2622 | PATCH | `/tactical-strategy-decision-management/video-sessions/:id` | 200 |  |

### team-culture-social-activities-team-bonding

| # | Method | Path | Status | Detail |
|---|---|---|---|---|
| 2629 | GET | `/team-culture-social-activities-team-bonding/birthdays` | 200 |  |
| 2630 | POST | `/team-culture-social-activities-team-bonding/birthdays` | 201 |  |
| 2631 | GET | `/team-culture-social-activities-team-bonding/birthdays/:id` | 200 |  |
| 2632 | PATCH | `/team-culture-social-activities-team-bonding/birthdays/:id` | 200 |  |
| 2636 | GET | `/team-culture-social-activities-team-bonding/celebrations` | 200 |  |
| 2637 | POST | `/team-culture-social-activities-team-bonding/celebrations` | 201 |  |
| 2638 | GET | `/team-culture-social-activities-team-bonding/celebrations/:id` | 200 |  |
| 2639 | PATCH | `/team-culture-social-activities-team-bonding/celebrations/:id` | 200 |  |
| 2643 | GET | `/team-culture-social-activities-team-bonding/dietary-requirements` | 200 |  |
| 2644 | POST | `/team-culture-social-activities-team-bonding/dietary-requirements` | 201 |  |
| 2645 | GET | `/team-culture-social-activities-team-bonding/dietary-requirements/:id` | 200 |  |
| 2646 | PATCH | `/team-culture-social-activities-team-bonding/dietary-requirements/:id` | 200 |  |
| 2650 | GET | `/team-culture-social-activities-team-bonding/dinner-plans` | 200 |  |
| 2651 | POST | `/team-culture-social-activities-team-bonding/dinner-plans` | 201 |  |
| 2652 | GET | `/team-culture-social-activities-team-bonding/dinner-plans/:id` | 200 |  |
| 2653 | PATCH | `/team-culture-social-activities-team-bonding/dinner-plans/:id` | 200 |  |
| 2657 | GET | `/team-culture-social-activities-team-bonding/events` | 200 |  |
| 2658 | POST | `/team-culture-social-activities-team-bonding/events` | 201 |  |
| 2659 | GET | `/team-culture-social-activities-team-bonding/events/:id` | 200 |  |
| 2660 | PATCH | `/team-culture-social-activities-team-bonding/events/:id` | 200 |  |
| 2664 | GET | `/team-culture-social-activities-team-bonding/expenses` | 200 |  |
| 2665 | POST | `/team-culture-social-activities-team-bonding/expenses` | 201 |  |
| 2666 | GET | `/team-culture-social-activities-team-bonding/expenses/:id` | 200 |  |
| 2667 | PATCH | `/team-culture-social-activities-team-bonding/expenses/:id` | 200 |  |
| 2671 | GET | `/team-culture-social-activities-team-bonding/feedback` | 200 |  |
| 2672 | POST | `/team-culture-social-activities-team-bonding/feedback` | 201 |  |
| 2673 | GET | `/team-culture-social-activities-team-bonding/feedback/:id` | 200 |  |
| 2674 | PATCH | `/team-culture-social-activities-team-bonding/feedback/:id` | 200 |  |
| 2678 | GET | `/team-culture-social-activities-team-bonding/recognitions` | 200 |  |
| 2679 | POST | `/team-culture-social-activities-team-bonding/recognitions` | 201 |  |
| 2680 | GET | `/team-culture-social-activities-team-bonding/recognitions/:id` | 200 |  |
| 2681 | PATCH | `/team-culture-social-activities-team-bonding/recognitions/:id` | 200 |  |
| 2685 | GET | `/team-culture-social-activities-team-bonding/rsvps` | 200 |  |
| 2686 | POST | `/team-culture-social-activities-team-bonding/rsvps` | 201 |  |
| 2687 | GET | `/team-culture-social-activities-team-bonding/rsvps/:id` | 200 |  |
| 2688 | PATCH | `/team-culture-social-activities-team-bonding/rsvps/:id` | 200 |  |
| 2692 | GET | `/team-culture-social-activities-team-bonding/social-budgets` | 200 |  |
| 2693 | POST | `/team-culture-social-activities-team-bonding/social-budgets` | 201 |  |
| 2694 | GET | `/team-culture-social-activities-team-bonding/social-budgets/:id` | 200 |  |
| 2695 | PATCH | `/team-culture-social-activities-team-bonding/social-budgets/:id` | 200 |  |
| 2699 | GET | `/team-culture-social-activities-team-bonding/traditions` | 200 |  |
| 2700 | POST | `/team-culture-social-activities-team-bonding/traditions` | 201 |  |
| 2701 | GET | `/team-culture-social-activities-team-bonding/traditions/:id` | 200 |  |
| 2702 | PATCH | `/team-culture-social-activities-team-bonding/traditions/:id` | 200 |  |
| 2706 | GET | `/team-culture-social-activities-team-bonding/transport` | 200 |  |
| 2707 | POST | `/team-culture-social-activities-team-bonding/transport` | 201 |  |
| 2708 | GET | `/team-culture-social-activities-team-bonding/transport/:id` | 200 |  |
| 2709 | PATCH | `/team-culture-social-activities-team-bonding/transport/:id` | 200 |  |

### travel-accommodation-relocation

| # | Method | Path | Status | Detail |
|---|---|---|---|---|
| 2716 | GET | `/travel-accommodation-relocation/accommodations` | 200 |  |
| 2717 | POST | `/travel-accommodation-relocation/accommodations` | 201 |  |
| 2718 | GET | `/travel-accommodation-relocation/accommodations/:id` | 200 |  |
| 2719 | PATCH | `/travel-accommodation-relocation/accommodations/:id` | 200 |  |
| 2723 | GET | `/travel-accommodation-relocation/family-travel` | 200 |  |
| 2724 | POST | `/travel-accommodation-relocation/family-travel` | 201 |  |
| 2725 | GET | `/travel-accommodation-relocation/family-travel/:id` | 200 |  |
| 2726 | PATCH | `/travel-accommodation-relocation/family-travel/:id` | 200 |  |
| 2730 | GET | `/travel-accommodation-relocation/housing-support` | 200 |  |
| 2731 | POST | `/travel-accommodation-relocation/housing-support` | 201 |  |
| 2732 | GET | `/travel-accommodation-relocation/housing-support/:id` | 200 |  |
| 2733 | PATCH | `/travel-accommodation-relocation/housing-support/:id` | 200 |  |
| 2737 | GET | `/travel-accommodation-relocation/relocation-cases` | 200 |  |
| 2738 | POST | `/travel-accommodation-relocation/relocation-cases` | 201 |  |
| 2739 | GET | `/travel-accommodation-relocation/relocation-cases/:id` | 200 |  |
| 2740 | PATCH | `/travel-accommodation-relocation/relocation-cases/:id` | 200 |  |
| 2744 | GET | `/travel-accommodation-relocation/relocation-tasks` | 200 |  |
| 2745 | POST | `/travel-accommodation-relocation/relocation-tasks` | 201 |  |
| 2746 | GET | `/travel-accommodation-relocation/relocation-tasks/:id` | 404 | {"error":"RelocationTasks not found","code":"ACCOM_RELOCATION_TASKS_NOT_FOUND","details":{"relocation_tasksId":"1cf2094e-e9d4-4e56-b25f-adc4c2617dbf"},"requestId":"cb88025b-244b-4a39-91b2-9528e82508c4"} |
| 2747 | PATCH | `/travel-accommodation-relocation/relocation-tasks/:id` | 404 | {"error":"RelocationTasks not found","code":"ACCOM_RELOCATION_TASKS_NOT_FOUND","details":{"relocation_tasksId":"1cf2094e-e9d4-4e56-b25f-adc4c2617dbf"},"requestId":"0fa48627-477b-40c5-8e7b-d0ce9f6bc467"} |
| 2751 | GET | `/travel-accommodation-relocation/reservations` | 200 |  |
| 2752 | POST | `/travel-accommodation-relocation/reservations` | 201 |  |
| 2753 | GET | `/travel-accommodation-relocation/reservations/:id` | 200 |  |
| 2754 | PATCH | `/travel-accommodation-relocation/reservations/:id` | 200 |  |
| 2755 | POST | `/travel-accommodation-relocation/reservations/:id/approve` | 200 |  |
| 2756 | POST | `/travel-accommodation-relocation/reservations/:id/reject` | 422 | {"error":"Invalid reservations status transition","code":"ACCOM_RESERVATIONS_INVALID_TRANSITION","details":{"from":"cancelled","to":"cancelled"},"requestId":"72ad1fc5-6e79-467b-9cc5-a9a8171a05e5"} |
| 2760 | GET | `/travel-accommodation-relocation/room-allocations` | 200 |  |
| 2761 | POST | `/travel-accommodation-relocation/room-allocations` | 201 |  |
| 2762 | GET | `/travel-accommodation-relocation/room-allocations/:id` | 200 |  |
| 2763 | PATCH | `/travel-accommodation-relocation/room-allocations/:id` | 200 |  |
| 2767 | GET | `/travel-accommodation-relocation/visa-applications` | 200 |  |
| 2768 | POST | `/travel-accommodation-relocation/visa-applications` | 201 |  |
| 2769 | GET | `/travel-accommodation-relocation/visa-applications/:id` | 200 |  |
| 2770 | PATCH | `/travel-accommodation-relocation/visa-applications/:id` | 200 |  |

### travel-logistics-management

| # | Method | Path | Status | Detail |
|---|---|---|---|---|
| 2777 | GET | `/travel-logistics-management/bookings` | 200 |  |
| 2778 | POST | `/travel-logistics-management/bookings` | 201 |  |
| 2779 | GET | `/travel-logistics-management/bookings/:id` | 200 |  |
| 2780 | PATCH | `/travel-logistics-management/bookings/:id` | 200 |  |
| 2784 | GET | `/travel-logistics-management/disruptions` | 200 |  |
| 2785 | POST | `/travel-logistics-management/disruptions` | 201 |  |
| 2786 | GET | `/travel-logistics-management/disruptions/:id` | 200 |  |
| 2787 | PATCH | `/travel-logistics-management/disruptions/:id` | 200 |  |
| 2791 | GET | `/travel-logistics-management/equipment-shipments` | 200 |  |
| 2792 | POST | `/travel-logistics-management/equipment-shipments` | 201 |  |
| 2793 | GET | `/travel-logistics-management/equipment-shipments/:id` | 200 |  |
| 2794 | PATCH | `/travel-logistics-management/equipment-shipments/:id` | 200 |  |
| 2798 | GET | `/travel-logistics-management/itineraries` | 200 |  |
| 2799 | POST | `/travel-logistics-management/itineraries` | 201 |  |
| 2800 | GET | `/travel-logistics-management/itineraries/:id` | 200 |  |
| 2801 | PATCH | `/travel-logistics-management/itineraries/:id` | 200 |  |
| 2805 | GET | `/travel-logistics-management/transfers` | 200 |  |
| 2806 | POST | `/travel-logistics-management/transfers` | 201 |  |
| 2807 | GET | `/travel-logistics-management/transfers/:id` | 200 |  |
| 2808 | PATCH | `/travel-logistics-management/transfers/:id` | 200 |  |
| 2812 | GET | `/travel-logistics-management/travel-documents` | 200 |  |
| 2813 | POST | `/travel-logistics-management/travel-documents` | 201 |  |
| 2814 | GET | `/travel-logistics-management/travel-documents/:id` | 200 |  |
| 2815 | PATCH | `/travel-logistics-management/travel-documents/:id` | 200 |  |
| 2819 | GET | `/travel-logistics-management/travel-safety-plans` | 200 |  |
| 2820 | POST | `/travel-logistics-management/travel-safety-plans` | 201 |  |
| 2821 | GET | `/travel-logistics-management/travel-safety-plans/:id` | 404 | {"error":"TravelSafetyPlans not found","code":"LOGI_TRAVEL_SAFETY_PLANS_NOT_FOUND","details":{"travel_safety_plansId":"deda8e61-1220-4412-9afb-7ab49eeff3d4"},"requestId":"f474ba61-ebe0-472e-b61e-7fab23dc17ae"} |
| 2822 | PATCH | `/travel-logistics-management/travel-safety-plans/:id` | 404 | {"error":"TravelSafetyPlans not found","code":"LOGI_TRAVEL_SAFETY_PLANS_NOT_FOUND","details":{"travel_safety_plansId":"deda8e61-1220-4412-9afb-7ab49eeff3d4"},"requestId":"34bddf11-cc17-4fe5-af61-26f0c2ec73b4"} |
| 2823 | POST | `/travel-logistics-management/travel-safety-plans/:id/approve` | 404 | {"error":"TravelSafetyPlans not found","code":"LOGI_TRAVEL_SAFETY_PLANS_NOT_FOUND","details":{"travel_safety_plansId":"deda8e61-1220-4412-9afb-7ab49eeff3d4"},"requestId":"1d87fbe4-c55a-4fcc-a016-ca371b31b6be"} |
| 2824 | POST | `/travel-logistics-management/travel-safety-plans/:id/reject` | 404 | {"error":"TravelSafetyPlans not found","code":"LOGI_TRAVEL_SAFETY_PLANS_NOT_FOUND","details":{"travel_safety_plansId":"deda8e61-1220-4412-9afb-7ab49eeff3d4"},"requestId":"d229f356-ac7f-453f-a40a-2b7f43b65d47"} |
| 2828 | GET | `/travel-logistics-management/traveller-manifest` | 200 |  |
| 2829 | POST | `/travel-logistics-management/traveller-manifest` | 201 |  |
| 2830 | GET | `/travel-logistics-management/traveller-manifest/:id` | 404 | {"error":"TravellerManifest not found","code":"LOGI_TRAVELLER_MANIFEST_NOT_FOUND","details":{"traveller_manifestId":"deda8e61-1220-4412-9afb-7ab49eeff3d4"},"requestId":"07ccddf5-3df7-4d90-ac04-d14d19ae5019"} |
| 2831 | PATCH | `/travel-logistics-management/traveller-manifest/:id` | 404 | {"error":"TravellerManifest not found","code":"LOGI_TRAVELLER_MANIFEST_NOT_FOUND","details":{"traveller_manifestId":"deda8e61-1220-4412-9afb-7ab49eeff3d4"},"requestId":"cbcc71a1-8fcf-45d7-a842-d3c8ee70d1b3"} |
| 2835 | GET | `/travel-logistics-management/trips` | 200 |  |
| 2836 | POST | `/travel-logistics-management/trips` | 201 |  |
| 2837 | GET | `/travel-logistics-management/trips/:id` | 200 |  |
| 2838 | PATCH | `/travel-logistics-management/trips/:id` | 200 |  |
