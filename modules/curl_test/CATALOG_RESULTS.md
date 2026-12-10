# Full Endpoint Catalog — Curl Results

- Generated: 2026-12-10 20:59:22
- Server: `http://localhost:4000/modules` (dev-auth token, demo club)
- Requests run: **1618** (720 parameter-free, 898 parameterized)
- 2xx/3xx: **1353** | non-2xx: **265**

## Status distribution

| Status | Count |
|---|---|
| 200 | 1048 |
| 201 | 305 |
| 400 | 27 |
| 404 | 178 |
| 409 | 10 |
| 422 | 36 |
| 500 | 14 |

## Per-module summary

| Module | Total | OK | 4xx | 5xx/ERR |
|---|---|---|---|---|
| academy-youth-development | 195 | 125 | 56 | 14 |
| ai-football-operations-intelligence | 18 | 17 | 1 | 0 |
| ai-manager-automation | 15 | 15 | 0 | 0 |
| change-impact-engine | 30 | 18 | 12 | 0 |
| club-command-centre | 24 | 24 | 0 | 0 |
| club-ethics-conduct-compliance | 52 | 47 | 5 | 0 |
| club-events-hospitality-community-engagement | 34 | 31 | 3 | 0 |
| club-knowledge-standard-operating-procedures | 28 | 23 | 5 | 0 |
| club-structure-hierarchy-governance | 44 | 39 | 5 | 0 |
| coaching-training-management | 34 | 21 | 13 | 0 |
| communication-internal-collaboration | 33 | 33 | 0 | 0 |
| contracts-transfers-registration | 39 | 34 | 5 | 0 |
| cross-department-dependency-engine | 17 | 15 | 2 | 0 |
| department-management | 20 | 7 | 13 | 0 |
| facilities-infrastructure-maintenance | 42 | 41 | 1 | 0 |
| finance-budgets-club-expenditure | 44 | 35 | 9 | 0 |
| fixture-matchweek-manager | 30 | 18 | 12 | 0 |
| injury-management-rehabilitation | 50 | 34 | 16 | 0 |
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
| squad-player-coordination | 34 | 15 | 19 | 0 |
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
| 69 | POST | `/academy-youth-development/assessments` | 500 | {"error":"Database query failed","code":"ACADEMY_DATABASE_ERROR","requestId":"14748c76-c788-45b7-b27f-40c8e03ad1c4"} |
| 70 | GET | `/academy-youth-development/assessments/:assessmentId` | 200 |  |
| 71 | PATCH | `/academy-youth-development/assessments/:assessmentId` | 200 |  |
| 75 | GET | `/academy-youth-development/attendance/report` | 200 |  |
| 76 | GET | `/academy-youth-development/attendance/players/:playerId/history` | 200 |  |
| 77 | GET | `/academy-youth-development/attendance/teams/:teamId/summary` | 200 |  |
| 78 | GET | `/academy-youth-development/attendance` | 200 |  |
| 79 | POST | `/academy-youth-development/attendance` | 404 | {"error":"Attendance register not found","code":"ACADEMY_ATTENDANCE_REGISTER_MISSING","details":{"sessionId":"(none scheduled)"},"requestId":"79536b79-76b6-4936-8195-c645421ef3ca"} |
| 80 | PATCH | `/academy-youth-development/attendance/:attendanceId` | 200 |  |
| 84 | GET | `/academy-youth-development/coaches` | 200 |  |
| 85 | POST | `/academy-youth-development/coaches` | 201 |  |
| 86 | GET | `/academy-youth-development/coaches/:coachId` | 200 |  |
| 87 | PATCH | `/academy-youth-development/coaches/:coachId` | 200 |  |
| 88 | GET | `/academy-youth-development/coaches/:coachId/teams` | 200 |  |
| 89 | POST | `/academy-youth-development/coaches/:coachId/qualifications` | 201 |  |
| 90 | PATCH | `/academy-youth-development/coaches/:coachId/qualifications/:qualificationId` | 200 |  |
| 94 | POST | `/academy-youth-development/contracts/webhooks/docusign` | 500 | {"error":"Internal server error","code":"internal_error"} |
| 95 | GET | `/academy-youth-development/contracts` | 200 |  |
| 96 | POST | `/academy-youth-development/contracts` | 201 |  |
| 97 | GET | `/academy-youth-development/contracts/:agreementId` | 404 | {"error":"Contract not found","code":"ACADEMY_CONTRACT_NOT_FOUND","details":{"contractId":"a9c52118-0d06-4891-bead-80b39ee3247e"},"requestId":"b4a887f0-8afa-442e-ac1d-bb8e3f74b61a"} |
| 98 | PATCH | `/academy-youth-development/contracts/:agreementId` | 404 | {"error":"Contract not found","code":"ACADEMY_CONTRACT_NOT_FOUND","details":{"contractId":"a9c52118-0d06-4891-bead-80b39ee3247e"},"requestId":"c502f9c7-212a-4c52-9e02-e60bea1010b1"} |
| 99 | POST | `/academy-youth-development/contracts/:agreementId/submit` | 404 | {"error":"Contract not found","code":"ACADEMY_CONTRACT_NOT_FOUND","details":{"contractId":"a9c52118-0d06-4891-bead-80b39ee3247e"},"requestId":"6b65a07c-63df-4550-b538-e3a72beefe46"} |
| 100 | POST | `/academy-youth-development/contracts/:agreementId/approve` | 404 | {"error":"Contract not found","code":"ACADEMY_CONTRACT_NOT_FOUND","details":{"contractId":"a9c52118-0d06-4891-bead-80b39ee3247e"},"requestId":"5ef6d325-cd40-4667-b93f-1fe72f491acf"} |
| 101 | POST | `/academy-youth-development/contracts/:agreementId/reject` | 400 | {"error":"Decision must be 'rejected'","code":"validation_error","requestId":"a59781d4-e9ff-422c-87b2-b027b2ba4501"} |
| 102 | POST | `/academy-youth-development/contracts/:agreementId/send-for-signature` | 404 | {"error":"Contract not found","code":"ACADEMY_CONTRACT_NOT_FOUND","details":{"contractId":"a9c52118-0d06-4891-bead-80b39ee3247e"},"requestId":"40b3f5e8-3dcd-4124-be5a-894997704e61"} |
| 103 | GET | `/academy-youth-development/contracts/:agreementId/signature-status` | 404 | {"error":"Contract not found","code":"ACADEMY_CONTRACT_NOT_FOUND","details":{"contractId":"a9c52118-0d06-4891-bead-80b39ee3247e"},"requestId":"04064e01-1ee9-48d6-8b88-fe5e8f7708ac"} |
| 104 | POST | `/academy-youth-development/contracts/:agreementId/renewals` | 404 | {"error":"Contract not found","code":"ACADEMY_CONTRACT_NOT_FOUND","details":{"contractId":"a9c52118-0d06-4891-bead-80b39ee3247e"},"requestId":"32816ac3-dcef-4bbd-b3a3-44977faeb6ab"} |
| 105 | POST | `/academy-youth-development/contracts/:agreementId/terminate` | 404 | {"error":"Contract not found","code":"ACADEMY_CONTRACT_NOT_FOUND","details":{"contractId":"a9c52118-0d06-4891-bead-80b39ee3247e"},"requestId":"6c425dc6-b1ed-4960-a266-da267f038d3a"} |
| 109 | GET | `/academy-youth-development/development-plans` | 200 |  |
| 110 | POST | `/academy-youth-development/development-plans` | 500 | {"error":"Database query failed","code":"ACADEMY_DATABASE_ERROR","requestId":"c495bbfe-49b2-4c32-894c-b5cf1234e4f3"} |
| 111 | GET | `/academy-youth-development/development-plans/:planId` | 200 |  |
| 112 | PATCH | `/academy-youth-development/development-plans/:planId` | 200 |  |
| 113 | POST | `/academy-youth-development/development-plans/:planId/goals` | 201 |  |
| 114 | PATCH | `/academy-youth-development/development-plans/:planId/goals/:goalId` | 200 |  |
| 115 | POST | `/academy-youth-development/development-plans/:planId/goals/:goalId/complete` | 422 | {"error":"Cannot transition goal from not_started to achieved","code":"ACADEMY_DEVELOPMENT_GOAL_TRANSITION_INVALID","details":{"from":"not_started","to":"achieved"},"requestId":"61f7ab31-0f65-40af-bd63-2be05ffb1bb6"} |
| 116 | POST | `/academy-youth-development/development-plans/:planId/reviews` | 201 |  |
| 117 | POST | `/academy-youth-development/development-plans/:planId/feedback` | 201 |  |
| 118 | GET | `/academy-youth-development/development-plans/:planId/history` | 200 |  |
| 122 | POST | `/academy-youth-development/documents/upload` | 400 | {"error":"No file was uploaded","code":"bad_request","requestId":"c0418014-fa14-4bc0-858c-09f6b9577ba9"} |
| 123 | GET | `/academy-youth-development/documents/players/:playerId` | 200 |  |
| 124 | GET | `/academy-youth-development/documents` | 200 |  |
| 125 | POST | `/academy-youth-development/documents` | 422 | {"error":"Invalid document: a playerId or guardianId is required","code":"ACADEMY_DOCUMENT_INVALID","requestId":"12c93238-12ef-45a4-9817-f9f5e796942a"} |
| 126 | GET | `/academy-youth-development/documents/:documentId` | 200 |  |
| 127 | POST | `/academy-youth-development/documents/:documentId/download-url` | 200 |  |
| 128 | PUT | `/academy-youth-development/documents/:documentId` | 400 | {"error":"No file was uploaded","code":"bad_request","requestId":"feb372be-f0b8-486c-a876-3f32fd9bc7b5"} |
| 129 | POST | `/academy-youth-development/documents/:documentId/verify` | 200 |  |
| 130 | POST | `/academy-youth-development/documents/:documentId/reject` | 422 | {"error":"Document verification failed","code":"ACADEMY_DOCUMENT_VERIFICATION_FAILED","details":{"documentId":"c10f6671-a39b-44d6-8107-9b5325c488c6"},"requestId":"2f710f56-323f-4cd3-b821-ddf4f2206e8a"} |
| 131 | PATCH | `/academy-youth-development/documents/:documentId/expiry` | 200 |  |
| 132 | GET | `/academy-youth-development/documents/:documentId/verification-history` | 200 |  |
| 136 | GET | `/academy-youth-development/education` | 200 |  |
| 137 | POST | `/academy-youth-development/education` | 500 | {"error":"Database query failed","code":"ACADEMY_DATABASE_ERROR","requestId":"e5625595-ba94-449b-85da-b58116600a31"} |
| 138 | GET | `/academy-youth-development/education/players/:playerId` | 200 |  |
| 139 | GET | `/academy-youth-development/education/:commitmentId` | 404 | {"error":"Education commitment not found","code":"not_found","details":{"commitmentId":"a9c52118-0d06-4891-bead-80b39ee3247e"},"requestId":"c98ca255-dd65-4792-8064-add8380eb05d"} |
| 140 | PATCH | `/academy-youth-development/education/:commitmentId` | 404 | {"error":"Education commitment not found","code":"not_found","details":{"commitmentId":"a9c52118-0d06-4891-bead-80b39ee3247e"},"requestId":"f593ed4f-8276-4e39-881c-ecc6e120916c"} |
| 141 | POST | `/academy-youth-development/education/:commitmentId/status` | 404 | {"error":"Education commitment not found","code":"not_found","details":{"commitmentId":"a9c52118-0d06-4891-bead-80b39ee3247e"},"requestId":"d3ae94e2-635a-4189-bb9b-85f11f9144ac"} |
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
| 156 | PATCH | `/academy-youth-development/events/:eventId` | 200 |  |
| 157 | POST | `/academy-youth-development/events/:eventId/cancel` | 200 |  |
| 158 | POST | `/academy-youth-development/events/:eventId/participants` | 400 | {"error":"Cannot register participants for a cancelled event","code":"validation_error","requestId":"8234f973-4318-41c7-a31e-91f425961a52"} |
| 159 | DELETE | `/academy-youth-development/events/:eventId/participants/:participantId` | 404 | {"error":"Participant not found","code":"not_found","details":{"participantId":"a9c52118-0d06-4891-bead-80b39ee3247e"},"requestId":"a353ae18-416f-40b3-bfdb-644131f24970"} |
| 163 | GET | `/academy-youth-development/fixtures` | 200 |  |
| 164 | POST | `/academy-youth-development/fixtures` | 201 |  |
| 165 | GET | `/academy-youth-development/fixtures/teams/:teamId` | 200 |  |
| 166 | GET | `/academy-youth-development/fixtures/:fixtureId` | 200 |  |
| 167 | PATCH | `/academy-youth-development/fixtures/:fixtureId` | 200 |  |
| 168 | POST | `/academy-youth-development/fixtures/:fixtureId/postpone` | 200 |  |
| 169 | POST | `/academy-youth-development/fixtures/:fixtureId/reschedule` | 400 | {"error":"scheduledAt is required","code":"validation_error","requestId":"702ec451-1352-4ccb-855b-b8cccb4ee31e"} |
| 170 | POST | `/academy-youth-development/fixtures/:fixtureId/cancel` | 200 |  |
| 171 | POST | `/academy-youth-development/fixtures/:fixtureId/result` | 400 | {"error":"Cannot move fixture from 'cancelled' to 'played'","code":"validation_error","requestId":"d06d1ade-a69b-4e45-80e2-a7946fe07e3c"} |
| 175 | POST | `/academy-youth-development/guardian-consents` | 500 | {"error":"Database query failed","code":"ACADEMY_DATABASE_ERROR","requestId":"ad50f89c-0952-41ad-b818-8eb2df2f8235"} |
| 176 | GET | `/academy-youth-development/guardian-consents/players/:playerId` | 200 |  |
| 177 | GET | `/academy-youth-development/guardian-consents/check` | 400 | {"error":"Query parameter validation failed","code":"validation_error","details":[{"code":"invalid_value","values":["photography","medical_treatment","activity_participation","data_processing","event_attendance","travel" |
| 178 | GET | `/academy-youth-development/guardian-consents/:consentId` | 404 | {"error":"Consent record not found","code":"not_found","details":{"consentId":"a9c52118-0d06-4891-bead-80b39ee3247e"},"requestId":"9c32f752-9734-421d-9ded-183902d7d3db"} |
| 179 | PATCH | `/academy-youth-development/guardian-consents/:consentId` | 404 | {"error":"Consent record not found","code":"not_found","details":{"consentId":"a9c52118-0d06-4891-bead-80b39ee3247e"},"requestId":"888f5f6d-a8f3-43bc-817c-a4d65bcd867b"} |
| 180 | POST | `/academy-youth-development/guardian-consents/:consentId/approve` | 404 | {"error":"Consent record not found","code":"not_found","details":{"consentId":"a9c52118-0d06-4891-bead-80b39ee3247e"},"requestId":"8e59f565-ce93-4922-8ee3-3e11f9299496"} |
| 181 | POST | `/academy-youth-development/guardian-consents/:consentId/withdraw` | 404 | {"error":"Consent record not found","code":"not_found","details":{"consentId":"a9c52118-0d06-4891-bead-80b39ee3247e"},"requestId":"e6627113-9b06-4a0f-a57c-9b5657908802"} |
| 182 | GET | `/academy-youth-development/guardian-consents/:consentId/history` | 404 | {"error":"Consent record not found","code":"not_found","details":{"consentId":"a9c52118-0d06-4891-bead-80b39ee3247e"},"requestId":"a110ad53-e022-4c29-87ed-f6e636af4419"} |
| 186 | GET | `/academy-youth-development/guardians` | 200 |  |
| 187 | POST | `/academy-youth-development/guardians` | 201 |  |
| 188 | GET | `/academy-youth-development/guardians/:guardianId` | 200 |  |
| 189 | PATCH | `/academy-youth-development/guardians/:guardianId` | 200 |  |
| 190 | POST | `/academy-youth-development/guardians/:guardianId/players` | 500 | {"error":"Database query failed","code":"ACADEMY_DATABASE_ERROR","requestId":"cc786edb-0899-4100-93fe-78cbb9b60f25"} |
| 191 | DELETE | `/academy-youth-development/guardians/:guardianId/players/:playerId` | 404 | {"error":"Active guardian-player relationship not found","code":"not_found","requestId":"00742b3d-0e4d-4a55-8648-d541a9ad086c"} |
| 192 | GET | `/academy-youth-development/guardians/:guardianId/players` | 200 |  |
| 193 | PATCH | `/academy-youth-development/guardians/:guardianId/contact-preferences` | 404 | {"error":"No active guardian-player relationships found","code":"not_found","requestId":"39bfe0eb-114e-42c4-9190-c1d71a295e53"} |
| 194 | POST | `/academy-youth-development/guardians/:guardianId/devices` | 201 |  |
| 198 | GET | `/academy-youth-development/pathways/players/:playerId/progression` | 200 |  |
| 199 | GET | `/academy-youth-development/pathways/players/:playerId/transitions` | 200 |  |
| 200 | POST | `/academy-youth-development/pathways/transitions` | 500 | {"error":"Database query failed","code":"ACADEMY_DATABASE_ERROR","requestId":"ced38515-6221-4205-b0ef-d10daa998a5e"} |
| 201 | POST | `/academy-youth-development/pathways/transitions/:transitionId/approve` | 404 | {"error":"Transition not found","code":"not_found","details":{"transitionId":"a9c52118-0d06-4891-bead-80b39ee3247e"},"requestId":"caabe200-ed2b-4cff-aac3-ffa94457bc25"} |
| 202 | POST | `/academy-youth-development/pathways/transitions/:transitionId/reject` | 404 | {"error":"Transition not found","code":"not_found","details":{"transitionId":"a9c52118-0d06-4891-bead-80b39ee3247e"},"requestId":"41353722-2979-46ec-ae83-5883f53c367a"} |
| 203 | GET | `/academy-youth-development/pathways` | 200 |  |
| 204 | POST | `/academy-youth-development/pathways` | 409 | {"error":"A pathway with this name already exists","code":"conflict","details":{"pathwayId":"a95b9093-4c4a-4fe4-8884-136ec534cb34"},"requestId":"3e69c8fb-8d38-462a-91eb-ccee62ccdc64"} |
| 205 | GET | `/academy-youth-development/pathways/:pathwayId` | 200 |  |
| 206 | PATCH | `/academy-youth-development/pathways/:pathwayId` | 200 |  |
| 207 | POST | `/academy-youth-development/pathways/:pathwayId/stages` | 400 | {"error":"A stage with order 1 already exists","code":"validation_error","requestId":"5996d99b-ebaa-4904-8a85-66c4477293c9"} |
| 208 | PATCH | `/academy-youth-development/pathways/:pathwayId/stages/:stageId` | 422 | {"error":"Invalid pathway stage: a9c52118-0d06-4891-bead-80b39ee3247e","code":"ACADEMY_PATHWAY_STAGE_INVALID","details":{"stage":"a9c52118-0d06-4891-bead-80b39ee3247e"},"requestId":"a27e19ed-3e7f-4522-b99d-de53f10f26d8"} |
| 212 | GET | `/academy-youth-development/placements` | 200 |  |
| 213 | POST | `/academy-youth-development/placements` | 500 | {"error":"Database query failed","code":"ACADEMY_DATABASE_ERROR","requestId":"c38db960-8f5a-4bf1-8b80-2f8a1c1d6f37"} |
| 214 | GET | `/academy-youth-development/placements/players/:playerId` | 200 |  |
| 215 | GET | `/academy-youth-development/placements/:placementId` | 200 |  |
| 216 | PATCH | `/academy-youth-development/placements/:placementId` | 200 |  |
| 217 | POST | `/academy-youth-development/placements/:placementId/approve` | 400 | {"error":"Cannot move placement from 'rejected' to 'approved'","code":"validation_error","requestId":"b15b757b-22ae-4f51-976b-4749d7f3d018"} |
| 218 | POST | `/academy-youth-development/placements/:placementId/reject` | 400 | {"error":"Cannot move placement from 'rejected' to 'rejected'","code":"validation_error","requestId":"72eb7acb-df27-4c24-b7c5-c2da96546573"} |
| 219 | POST | `/academy-youth-development/placements/:placementId/activate` | 400 | {"error":"Cannot move placement from 'rejected' to 'active'","code":"validation_error","requestId":"56433b9d-5e32-46f1-81f1-96abec98016b"} |
| 220 | POST | `/academy-youth-development/placements/:placementId/complete` | 400 | {"error":"Cannot move placement from 'rejected' to 'completed'","code":"validation_error","requestId":"c3154bd2-ccc0-448d-bc43-642c333f91ff"} |
| 221 | POST | `/academy-youth-development/placements/:placementId/terminate` | 400 | {"error":"Cannot move placement from 'rejected' to 'terminated'","code":"validation_error","requestId":"741a0c11-750f-481a-b4d7-8de164cf2f57"} |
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
| 238 | POST | `/academy-youth-development/registrations` | 500 | {"error":"Database query failed","code":"ACADEMY_DATABASE_ERROR","requestId":"88da8496-285f-43ef-911a-f3649d9332ea"} |
| 239 | GET | `/academy-youth-development/registrations/:registrationId` | 200 |  |
| 240 | PATCH | `/academy-youth-development/registrations/:registrationId` | 200 |  |
| 241 | POST | `/academy-youth-development/registrations/:registrationId/submit` | 200 |  |
| 242 | POST | `/academy-youth-development/registrations/:registrationId/approve` | 200 |  |
| 243 | POST | `/academy-youth-development/registrations/:registrationId/reject` | 400 | {"error":"Cannot reject an approved registration","code":"validation_error","requestId":"dba0a9bc-8368-487a-ba54-bd780cd8c250"} |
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
| 266 | POST | `/academy-youth-development/safeguarding/cases/:caseId/assign` | 500 | {"error":"Database query failed","code":"ACADEMY_DATABASE_ERROR","requestId":"606d6821-83b4-48d2-8505-80b0b07196ec"} |
| 267 | PATCH | `/academy-youth-development/safeguarding/cases/:caseId` | 200 |  |
| 268 | POST | `/academy-youth-development/safeguarding/cases/:caseId/actions` | 201 |  |
| 269 | POST | `/academy-youth-development/safeguarding/cases/:caseId/reviews` | 201 |  |
| 270 | GET | `/academy-youth-development/safeguarding/cases/:caseId/audit` | 200 |  |
| 274 | GET | `/academy-youth-development/scholarships` | 200 |  |
| 275 | POST | `/academy-youth-development/scholarships` | 500 | {"error":"Database query failed","code":"ACADEMY_DATABASE_ERROR","requestId":"adf652f7-ce5a-444b-80c8-a6d08fec1693"} |
| 276 | GET | `/academy-youth-development/scholarships/players/:playerId` | 200 |  |
| 277 | GET | `/academy-youth-development/scholarships/:scholarshipId` | 200 |  |
| 278 | PATCH | `/academy-youth-development/scholarships/:scholarshipId` | 200 |  |
| 279 | POST | `/academy-youth-development/scholarships/:scholarshipId/decision` | 400 | {"error":"Cannot 'awarded' a scholarship in status 'renewed'","code":"validation_error","requestId":"0b85a14d-112b-48b3-b6d6-309c1a96d5e5"} |
| 280 | POST | `/academy-youth-development/scholarships/:scholarshipId/renew` | 400 | {"error":"Only awarded scholarships can be renewed","code":"validation_error","requestId":"6828836a-9e04-4957-ad02-5c292d94d2d7"} |
| 284 | GET | `/academy-youth-development/teams` | 200 |  |
| 285 | POST | `/academy-youth-development/teams` | 400 | {"error":"Unknown age group: demo ageGroup","code":"validation_error","requestId":"1d4dfd1a-976e-4a7d-bd88-caa9988fe59f"} |
| 286 | GET | `/academy-youth-development/teams/:teamId` | 200 |  |
| 287 | PATCH | `/academy-youth-development/teams/:teamId` | 200 |  |
| 288 | POST | `/academy-youth-development/teams/:teamId/players` | 500 | {"error":"Database query failed","code":"ACADEMY_DATABASE_ERROR","requestId":"bae28467-8133-4b51-8b2a-861cc6473e49"} |
| 289 | DELETE | `/academy-youth-development/teams/:teamId/players/:playerId` | 422 | {"error":"Invalid team roster","code":"ACADEMY_TEAM_INVALID_ROSTER","details":{"reason":"Player is not an active member of this team"},"requestId":"650f4402-8dbb-417d-bda3-42845c458b2e"} |
| 290 | POST | `/academy-youth-development/teams/:teamId/coaches` | 500 | {"error":"Database query failed","code":"ACADEMY_DATABASE_ERROR","requestId":"968606cd-e820-4edc-a9ee-38d06f0dabab"} |
| 291 | DELETE | `/academy-youth-development/teams/:teamId/coaches/:coachId` | 422 | {"error":"Invalid team roster","code":"ACADEMY_TEAM_INVALID_ROSTER","details":{"reason":"Coach is not currently assigned to this team"},"requestId":"e229518d-d58e-466e-ac60-49db573b1351"} |
| 292 | GET | `/academy-youth-development/teams/:teamId/roster` | 200 |  |
| 293 | GET | `/academy-youth-development/teams/:teamId/history` | 200 |  |
| 297 | GET | `/academy-youth-development/training-sessions` | 200 |  |
| 298 | POST | `/academy-youth-development/training-sessions` | 500 | {"error":"Database query failed","code":"ACADEMY_DATABASE_ERROR","requestId":"0616236c-73a0-45b8-85cf-56c835de5086"} |
| 299 | GET | `/academy-youth-development/training-sessions/:sessionId` | 200 |  |
| 300 | PATCH | `/academy-youth-development/training-sessions/:sessionId` | 409 | {"error":"Training session is cancelled","code":"ACADEMY_TRAINING_SESSION_CANCELLED","details":{"sessionId":"a224491f-8ecd-4c7d-af21-e66ee3d1a163"},"requestId":"f54570fb-0911-4634-8222-b1ac2e07ee1d"} |
| 301 | POST | `/academy-youth-development/training-sessions/:sessionId/cancel` | 409 | {"error":"Training session is cancelled","code":"ACADEMY_TRAINING_SESSION_CANCELLED","details":{"sessionId":"a224491f-8ecd-4c7d-af21-e66ee3d1a163"},"requestId":"e6bbcaba-bde7-47c3-885f-85d4a5236ffb"} |
| 302 | PUT | `/academy-youth-development/training-sessions/:sessionId/coaches` | 409 | {"error":"Training session is cancelled","code":"ACADEMY_TRAINING_SESSION_CANCELLED","details":{"sessionId":"a224491f-8ecd-4c7d-af21-e66ee3d1a163"},"requestId":"76dc2149-8452-4b4a-a207-0f0a2cdff1ea"} |
| 303 | GET | `/academy-youth-development/training-sessions/:sessionId/participants` | 200 |  |
| 304 | POST | `/academy-youth-development/training-sessions/:sessionId/complete` | 400 | {"error":"Only scheduled or postponed sessions can be completed","code":"validation_error","requestId":"2ae34bb9-4591-4514-b94e-124bdef31a8b"} |
| 308 | POST | `/academy-youth-development/trials/applications` | 409 | {"error":"Duplicate trial application","code":"ACADEMY_TRIAL_DUPLICATE_APPLICATION","details":{"trialId":"7f5234d4-b35b-4288-aef4-555631be4c39","email":"demo@example.com"}} |
| 309 | GET | `/academy-youth-development/trials` | 200 |  |
| 310 | GET | `/academy-youth-development/trials/:trialId` | 200 |  |
| 311 | POST | `/academy-youth-development/trials/:trialId/schedule` | 400 | {"error":"Cannot schedule a trial in status 'rejected'","code":"validation_error","requestId":"8a86716e-0e85-45ce-9835-a6c5ad957e81"} |
| 312 | POST | `/academy-youth-development/trials/:trialId/feedback/scout` | 400 | {"error":"Cannot record feedback for a trial in status 'rejected'","code":"validation_error","requestId":"10be2ca3-3b35-4ade-bc16-423260e35817"} |
| 313 | POST | `/academy-youth-development/trials/:trialId/feedback/coach` | 400 | {"error":"Cannot record feedback for a trial in status 'rejected'","code":"validation_error","requestId":"cf1925cf-6480-4993-9ba0-6b8b7c595805"} |
| 314 | POST | `/academy-youth-development/trials/:trialId/decision` | 200 |  |
| 315 | POST | `/academy-youth-development/trials/:trialId/approve` | 200 |  |
| 316 | POST | `/academy-youth-development/trials/:trialId/reject` | 200 |  |
| 317 | POST | `/academy-youth-development/trials/:trialId/convert` | 400 | {"error":"Only offered trials can be converted to players","code":"validation_error","requestId":"950baf4c-f009-42b8-8a46-c5adea63fa72"} |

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
| 350 | POST | `/ai-football-operations-intelligence/suggestions/:id/reject` | 422 | {"error":"Invalid suggestions status transition","code":"AIOPS_SUGGESTIONS_INVALID_TRANSITION","details":{"from":"rejected","to":"rejected"},"requestId":"71f6bd1c-6c4a-457b-9252-842b0eef852c"} |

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
| 385 | POST | `/change-impact-engine/action-plans` | 404 | {"error":"Impact assessment not found","code":"IMPACT_ASSESSMENT_NOT_FOUND","details":{"assessmentId":"22222222-2222-4222-8222-222222222201"},"requestId":"bdae0ad3-347f-4d35-80a6-55faf3d8f2e7"} |
| 386 | GET | `/change-impact-engine/action-plans/:id` | 404 | {"error":"Action plan not found","code":"IMPACT_ACTION_PLAN_NOT_FOUND","details":{"actionPlanId":"cfbb4dd0-7138-4ee9-9d2a-9b165b597bcd"},"requestId":"be257fb9-2d3d-4109-8fb3-c05050ed0f8a"} |
| 387 | PATCH | `/change-impact-engine/action-plans/:id` | 404 | {"error":"Action plan not found","code":"IMPACT_ACTION_PLAN_NOT_FOUND","details":{"actionPlanId":"cfbb4dd0-7138-4ee9-9d2a-9b165b597bcd"},"requestId":"93ba135a-50c3-4ad8-a670-2ce0601826a3"} |
| 391 | GET | `/change-impact-engine/affected-modules` | 200 |  |
| 392 | POST | `/change-impact-engine/affected-modules` | 404 | {"error":"Impact assessment not found","code":"IMPACT_ASSESSMENT_NOT_FOUND","details":{"assessmentId":"22222222-2222-4222-8222-222222222201"},"requestId":"89a2ddf0-e1f5-4809-861e-4de9b83e7f29"} |
| 393 | GET | `/change-impact-engine/affected-modules/:id` | 404 | {"error":"Affected module record not found","code":"IMPACT_AFFECTED_MODULE_NOT_FOUND","details":{"moduleId":"cfbb4dd0-7138-4ee9-9d2a-9b165b597bcd"},"requestId":"cecf9da5-3993-4e41-bc0a-902d36ded9d5"} |
| 394 | PATCH | `/change-impact-engine/affected-modules/:id` | 404 | {"error":"Affected module record not found","code":"IMPACT_AFFECTED_MODULE_NOT_FOUND","details":{"moduleId":"cfbb4dd0-7138-4ee9-9d2a-9b165b597bcd"},"requestId":"ee8e644d-da80-4490-a556-39b14229475d"} |
| 398 | GET | `/change-impact-engine/change-events` | 200 |  |
| 399 | POST | `/change-impact-engine/change-events` | 201 |  |
| 400 | GET | `/change-impact-engine/change-events/:id` | 200 |  |
| 401 | PATCH | `/change-impact-engine/change-events/:id` | 200 |  |
| 405 | GET | `/change-impact-engine/impact-assessments` | 200 |  |
| 406 | POST | `/change-impact-engine/impact-assessments` | 404 | {"error":"Change event not found","code":"IMPACT_CHANGE_EVENT_NOT_FOUND","details":{"changeEventId":"22222222-2222-4222-8222-222222222201"},"requestId":"cb9c0258-9a1d-48b5-811c-a71ccec673ef"} |
| 407 | GET | `/change-impact-engine/impact-assessments/:id` | 404 | {"error":"Impact assessment not found","code":"IMPACT_ASSESSMENT_NOT_FOUND","details":{"assessmentId":"cfbb4dd0-7138-4ee9-9d2a-9b165b597bcd"},"requestId":"8b60c4c2-c14c-4ae5-b2a8-1972b80eed06"} |
| 408 | PATCH | `/change-impact-engine/impact-assessments/:id` | 404 | {"error":"Impact assessment not found","code":"IMPACT_ASSESSMENT_NOT_FOUND","details":{"assessmentId":"cfbb4dd0-7138-4ee9-9d2a-9b165b597bcd"},"requestId":"aaacd3d9-c0e2-46a8-84a6-20af0815936f"} |
| 412 | GET | `/change-impact-engine/rules` | 200 |  |
| 413 | POST | `/change-impact-engine/rules` | 201 |  |
| 414 | GET | `/change-impact-engine/rules/:id` | 200 |  |
| 415 | PATCH | `/change-impact-engine/rules/:id` | 200 |  |
| 416 | POST | `/change-impact-engine/rules/:id/approve` | 200 |  |
| 417 | POST | `/change-impact-engine/rules/:id/reject` | 200 |  |
| 421 | GET | `/change-impact-engine/workflow-runs` | 200 |  |
| 422 | POST | `/change-impact-engine/workflow-runs` | 404 | {"error":"Workflow template not found","code":"IMPACT_WORKFLOW_TEMPLATE_NOT_FOUND","details":{"templateId":"22222222-2222-4222-8222-222222222201"},"requestId":"4ac4d62a-cd38-4149-ae95-8decf5e76b1e"} |
| 423 | GET | `/change-impact-engine/workflow-runs/:id` | 404 | {"error":"Workflow run not found","code":"IMPACT_WORKFLOW_RUN_NOT_FOUND","details":{"runId":"314cdec9-599a-4c77-8580-a16798740fae"},"requestId":"ed468098-5c76-4d31-ad07-1c228c3fb7d0"} |
| 424 | PATCH | `/change-impact-engine/workflow-runs/:id` | 404 | {"error":"Workflow run not found","code":"IMPACT_WORKFLOW_RUN_NOT_FOUND","details":{"runId":"314cdec9-599a-4c77-8580-a16798740fae"},"requestId":"9516bf02-405e-4f32-bead-0f7b687da1a3"} |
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
| 499 | GET | `/club-ethics-conduct-compliance/audits/:id` | 404 | {"error":"Audits not found","code":"ETHICS_AUDITS_NOT_FOUND","details":{"auditsId":"a69fc065-147a-4319-bc3d-fecde816a03f"},"requestId":"33ba8cee-f9b2-4b1d-b033-54548d2096d8"} |
| 500 | PATCH | `/club-ethics-conduct-compliance/audits/:id` | 404 | {"error":"Audits not found","code":"ETHICS_AUDITS_NOT_FOUND","details":{"auditsId":"a69fc065-147a-4319-bc3d-fecde816a03f"},"requestId":"db75b17c-647e-49a0-83e2-438e967ab913"} |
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
| 539 | POST | `/club-ethics-conduct-compliance/policies/:id/reject` | 422 | {"error":"Invalid policies status transition","code":"ETHICS_POLICIES_INVALID_TRANSITION","details":{"from":"active","to":"active"},"requestId":"175cc194-cb40-443c-86e2-8c482cc636fd"} |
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
| 559 | GET | `/club-ethics-conduct-compliance/training-courses/:id` | 404 | {"error":"TrainingCourses not found","code":"ETHICS_TRAINING_COURSES_NOT_FOUND","details":{"training_coursesId":"0fe387cd-cebe-496e-9efb-a8b2897314e8"},"requestId":"06ef67da-0531-464b-9e2b-e967d086543b"} |
| 560 | PATCH | `/club-ethics-conduct-compliance/training-courses/:id` | 404 | {"error":"TrainingCourses not found","code":"ETHICS_TRAINING_COURSES_NOT_FOUND","details":{"training_coursesId":"0fe387cd-cebe-496e-9efb-a8b2897314e8"},"requestId":"fa54e377-c95b-4ca3-9a37-a35a2182b054"} |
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
| 579 | POST | `/club-events-hospitality-community-engagement/appearances/:id/reject` | 422 | {"error":"Invalid appearances status transition","code":"CEVENT_APPEARANCES_INVALID_TRANSITION","details":{"from":"completed","to":"completed"},"requestId":"235069fd-2334-4ab3-b578-6a1fba7933fa"} |
| 583 | GET | `/club-events-hospitality-community-engagement/event-reports` | 200 |  |
| 584 | POST | `/club-events-hospitality-community-engagement/event-reports` | 201 |  |
| 585 | GET | `/club-events-hospitality-community-engagement/event-reports/:id` | 200 |  |
| 586 | PATCH | `/club-events-hospitality-community-engagement/event-reports/:id` | 200 |  |
| 590 | GET | `/club-events-hospitality-community-engagement/events` | 200 |  |
| 591 | POST | `/club-events-hospitality-community-engagement/events` | 201 |  |
| 592 | GET | `/club-events-hospitality-community-engagement/events/:id` | 404 | {"error":"Events not found","code":"CEVENT_EVENTS_NOT_FOUND","details":{"eventsId":"4b2791f9-23b3-4d29-92ca-3f03c131e7d4"},"requestId":"9925ec23-87c6-491f-a0ef-ab00e4c1b034"} |
| 593 | PATCH | `/club-events-hospitality-community-engagement/events/:id` | 404 | {"error":"Events not found","code":"CEVENT_EVENTS_NOT_FOUND","details":{"eventsId":"4b2791f9-23b3-4d29-92ca-3f03c131e7d4"},"requestId":"598fc1f6-03d2-4306-96a5-20dd8f05a0c3"} |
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
| 658 | GET | `/club-knowledge-standard-operating-procedures/documents/:id` | 404 | {"error":"Documents not found","code":"SOP_DOCUMENTS_NOT_FOUND","details":{"documentsId":"b8c039cd-c546-407d-94b6-24fe1133fc9c"},"requestId":"7d761cac-355b-4ea7-a717-2e4bfd63ebe2"} |
| 659 | PATCH | `/club-knowledge-standard-operating-procedures/documents/:id` | 404 | {"error":"Documents not found","code":"SOP_DOCUMENTS_NOT_FOUND","details":{"documentsId":"b8c039cd-c546-407d-94b6-24fe1133fc9c"},"requestId":"f51bdc5f-cb43-42e3-8d47-e2390a73b018"} |
| 660 | POST | `/club-knowledge-standard-operating-procedures/documents/:id/approve` | 404 | {"error":"Documents not found","code":"SOP_DOCUMENTS_NOT_FOUND","details":{"documentsId":"b8c039cd-c546-407d-94b6-24fe1133fc9c"},"requestId":"b5218459-f37e-48ed-b37c-9a98d2fd974d"} |
| 661 | POST | `/club-knowledge-standard-operating-procedures/documents/:id/reject` | 404 | {"error":"Documents not found","code":"SOP_DOCUMENTS_NOT_FOUND","details":{"documentsId":"b8c039cd-c546-407d-94b6-24fe1133fc9c"},"requestId":"706be1b0-3aa4-466a-8d55-8587e2aeaecc"} |
| 665 | GET | `/club-knowledge-standard-operating-procedures/procedures` | 200 |  |
| 666 | POST | `/club-knowledge-standard-operating-procedures/procedures` | 201 |  |
| 667 | GET | `/club-knowledge-standard-operating-procedures/procedures/:id` | 200 |  |
| 668 | PATCH | `/club-knowledge-standard-operating-procedures/procedures/:id` | 200 |  |
| 669 | POST | `/club-knowledge-standard-operating-procedures/procedures/:id/approve` | 200 |  |
| 670 | POST | `/club-knowledge-standard-operating-procedures/procedures/:id/reject` | 422 | {"error":"Invalid procedures status transition","code":"SOP_PROCEDURES_INVALID_TRANSITION","details":{"from":"active","to":"active"},"requestId":"9664bb51-ac1a-4755-ae02-f74b354effdc"} |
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
| 702 | POST | `/club-structure-hierarchy-governance/delegations/:id/approve` | 422 | {"error":"Invalid delegations status transition","code":"GOV_DELEGATIONS_INVALID_TRANSITION","details":{"from":"active","to":"active"},"requestId":"64f59da8-0d8a-4543-89a1-67b744b9955f"} |
| 703 | POST | `/club-structure-hierarchy-governance/delegations/:id/reject` | 422 | {"error":"Invalid delegations status transition","code":"GOV_DELEGATIONS_INVALID_TRANSITION","details":{"from":"active","to":"active"},"requestId":"403006a9-a475-4549-9963-d68dfb216c0e"} |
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
| 733 | POST | `/club-structure-hierarchy-governance/policies/:id/reject` | 422 | {"error":"Invalid policies status transition","code":"GOV_POLICIES_INVALID_TRANSITION","details":{"from":"active","to":"active"},"requestId":"bccdbae6-4a51-41cd-8e7d-411cbd1d5be9"} |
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
| 753 | GET | `/club-structure-hierarchy-governance/roles/:id` | 404 | {"error":"Roles not found","code":"GOV_ROLES_NOT_FOUND","details":{"rolesId":"c44706bc-c33a-43ac-afdf-68af29100ced"},"requestId":"607552c1-e9aa-4bfc-a76e-a714f0b24652"} |
| 754 | PATCH | `/club-structure-hierarchy-governance/roles/:id` | 404 | {"error":"Roles not found","code":"GOV_ROLES_NOT_FOUND","details":{"rolesId":"c44706bc-c33a-43ac-afdf-68af29100ced"},"requestId":"6d16cb8c-8d12-45c7-8b2a-6dd6bfc4e19c"} |

### coaching-training-management

| # | Method | Path | Status | Detail |
|---|---|---|---|---|
| 761 | GET | `/coaching-training-management/attendance` | 200 |  |
| 762 | POST | `/coaching-training-management/attendance` | 404 | {"error":"Session for attendance record not found","code":"COACH_ATTENDANCE_SESSION_NOT_FOUND","details":{"sessionId":"22222222-2222-4222-8222-222222222201"},"requestId":"824fd267-fcdd-45dc-836d-e4ac62d9912d"} |
| 763 | GET | `/coaching-training-management/attendance/:id` | 404 | {"error":"Attendance record not found","code":"COACH_ATTENDANCE_NOT_FOUND","details":{"attendanceId":"d8ee3896-89de-4f2a-9991-d8422efc4601"},"requestId":"6fc9f39f-933a-4998-877c-59955281c755"} |
| 764 | PATCH | `/coaching-training-management/attendance/:id` | 404 | {"error":"Attendance record not found","code":"COACH_ATTENDANCE_NOT_FOUND","details":{"attendanceId":"d8ee3896-89de-4f2a-9991-d8422efc4601"},"requestId":"69fa61f9-2ccf-4e74-8b51-aad0be08150a"} |
| 768 | GET | `/coaching-training-management/coach-assignments` | 200 |  |
| 769 | POST | `/coaching-training-management/coach-assignments` | 404 | {"error":"Session for coach assignment not found","code":"COACH_ASSIGNMENT_SESSION_NOT_FOUND","details":{"sessionId":"22222222-2222-4222-8222-222222222201"},"requestId":"419ace25-2f3e-4c90-ad58-2a54ce1d90bd"} |
| 770 | GET | `/coaching-training-management/coach-assignments/:id` | 404 | {"error":"Coach assignment not found","code":"COACH_ASSIGNMENT_NOT_FOUND","details":{"assignmentId":"d8ee3896-89de-4f2a-9991-d8422efc4601"},"requestId":"b616ec6b-0bbf-43d1-848e-dae32837e31a"} |
| 771 | PATCH | `/coaching-training-management/coach-assignments/:id` | 404 | {"error":"Coach assignment not found","code":"COACH_ASSIGNMENT_NOT_FOUND","details":{"assignmentId":"d8ee3896-89de-4f2a-9991-d8422efc4601"},"requestId":"9bcfd61c-bea6-4e37-b037-bf4026fdbe82"} |
| 775 | GET | `/coaching-training-management/development-objectives` | 200 |  |
| 776 | POST | `/coaching-training-management/development-objectives` | 201 |  |
| 777 | GET | `/coaching-training-management/development-objectives/:id` | 200 |  |
| 778 | PATCH | `/coaching-training-management/development-objectives/:id` | 200 |  |
| 782 | GET | `/coaching-training-management/drills` | 200 |  |
| 783 | POST | `/coaching-training-management/drills` | 201 |  |
| 784 | GET | `/coaching-training-management/drills/:id` | 200 |  |
| 785 | PATCH | `/coaching-training-management/drills/:id` | 200 |  |
| 789 | GET | `/coaching-training-management/session-plans` | 200 |  |
| 790 | POST | `/coaching-training-management/session-plans` | 404 | {"error":"Session for plan not found","code":"COACH_SESSION_PLAN_SESSION_NOT_FOUND","details":{"sessionId":"22222222-2222-4222-8222-222222222201"},"requestId":"e258c498-b022-4302-9763-6cb84979b6fb"} |
| 791 | GET | `/coaching-training-management/session-plans/:id` | 404 | {"error":"Session plan not found","code":"COACH_SESSION_PLAN_NOT_FOUND","details":{"planId":"1f0756c6-38e6-45e1-8475-22e4c6b43cba"},"requestId":"453fcced-5e2d-4b79-b093-362c70c1dfee"} |
| 792 | PATCH | `/coaching-training-management/session-plans/:id` | 404 | {"error":"Session plan not found","code":"COACH_SESSION_PLAN_NOT_FOUND","details":{"planId":"1f0756c6-38e6-45e1-8475-22e4c6b43cba"},"requestId":"3351ea4a-7fa9-4095-8143-13ce83eb1944"} |
| 793 | POST | `/coaching-training-management/session-plans/:id/approve` | 404 | {"error":"Session plan not found","code":"COACH_SESSION_PLAN_NOT_FOUND","details":{"planId":"1f0756c6-38e6-45e1-8475-22e4c6b43cba"},"requestId":"300a4ec9-78b8-4d8f-8925-7a3d9e4195bb"} |
| 794 | POST | `/coaching-training-management/session-plans/:id/reject` | 404 | {"error":"Session plan not found","code":"COACH_SESSION_PLAN_NOT_FOUND","details":{"planId":"1f0756c6-38e6-45e1-8475-22e4c6b43cba"},"requestId":"486cd4aa-da57-44ae-bc74-d521d8ae0e48"} |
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
| 814 | GET | `/coaching-training-management/training-programmes/:id` | 404 | {"error":"Training programme not found","code":"COACH_TRAINING_PROGRAMME_NOT_FOUND","details":{"programmeId":"ba148827-34a6-4282-9550-04132d7760ad"},"requestId":"560d9429-a96b-4e41-a0f2-5c279f570727"} |
| 815 | PATCH | `/coaching-training-management/training-programmes/:id` | 404 | {"error":"Training programme not found","code":"COACH_TRAINING_PROGRAMME_NOT_FOUND","details":{"programmeId":"ba148827-34a6-4282-9550-04132d7760ad"},"requestId":"49dbc489-ac85-41a4-9db3-03a48c408adf"} |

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
| 890 | POST | `/contracts-transfers-registration/contracts/:id/approve` | 422 | {"error":"Invalid contract status transition","code":"CTR_CONTRACT_INVALID_TRANSITION","details":{"from":"approved","to":"approved"},"requestId":"a95959df-87bd-48df-b092-186bb12cf6aa"} |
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
| 912 | POST | `/contracts-transfers-registration/registrations/:id/submit` | 422 | {"error":"Invalid registration status transition","code":"CTR_REGISTRATION_INVALID_TRANSITION","details":{"from":"submitted","to":"submitted"},"requestId":"cab0951a-df20-4cf4-99f0-492f486eea00"} |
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
| 932 | GET | `/contracts-transfers-registration/transfers/:id` | 404 | {"error":"Transfer not found","code":"CTR_TRANSFER_NOT_FOUND","details":{"transferId":"a97834f3-625b-40a0-a31b-b63d2cb52ddc"},"requestId":"8e289e08-a6f3-4843-881c-955677e735b9"} |
| 933 | PATCH | `/contracts-transfers-registration/transfers/:id` | 404 | {"error":"Transfer not found","code":"CTR_TRANSFER_NOT_FOUND","details":{"transferId":"a97834f3-625b-40a0-a31b-b63d2cb52ddc"},"requestId":"fd3f040f-9d06-4f06-a30b-0ee90582e84f"} |
| 934 | POST | `/contracts-transfers-registration/transfers/:id/approve` | 404 | {"error":"Transfer not found","code":"CTR_TRANSFER_NOT_FOUND","details":{"transferId":"a97834f3-625b-40a0-a31b-b63d2cb52ddc"},"requestId":"ec9372c2-fede-48f2-a79e-d5d30a007b32"} |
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
| 958 | GET | `/cross-department-dependency-engine/dependency-rules/:id` | 404 | {"error":"Dependency rule not found","code":"DEPENDENCY_ENGINE_DEPENDENCY_RULE_NOT_FOUND","details":{"ruleId":"b54e65b6-a957-4b75-ba7d-15b3081979bc"},"requestId":"ef2c9f78-32a6-4aef-9089-53fb654e4928"} |
| 959 | PATCH | `/cross-department-dependency-engine/dependency-rules/:id` | 404 | {"error":"Dependency rule not found","code":"DEPENDENCY_ENGINE_DEPENDENCY_RULE_NOT_FOUND","details":{"ruleId":"b54e65b6-a957-4b75-ba7d-15b3081979bc"},"requestId":"8c6e2325-452b-4735-a6e2-fe0abc0681c6"} |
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
| 981 | POST | `/department-management/cross-department-requests` | 400 | {"error":"Source and target departments must differ","code":"DEPT_CROSS_DEPARTMENT_REQUEST_SAME_DEPARTMENT","requestId":"11edd345-ce1a-4a3b-bacf-d3c6d6ee7db4"} |
| 982 | GET | `/department-management/cross-department-requests/:id` | 404 | {"error":"Cross-department request not found","code":"DEPT_CROSS_DEPARTMENT_REQUEST_NOT_FOUND","details":{"requestId":"5bd495f1-cf46-4305-b97e-b1cc88733116"},"requestId":"9aafcb39-0411-4d87-98bb-d9897798b4ea"} |
| 983 | PATCH | `/department-management/cross-department-requests/:id` | 404 | {"error":"Cross-department request not found","code":"DEPT_CROSS_DEPARTMENT_REQUEST_NOT_FOUND","details":{"requestId":"5bd495f1-cf46-4305-b97e-b1cc88733116"},"requestId":"505ad9c5-ca19-4561-a8ed-551a899a36a4"} |
| 987 | GET | `/department-management/departments` | 200 |  |
| 988 | POST | `/department-management/departments` | 400 | {"error":"Department code already exists: DEMO CODE","code":"DEPT_VALIDATION_ERROR","details":{"code":"DEMO CODE"},"requestId":"5bb6c6f8-a963-4c28-af7b-5150b9952f42"} |
| 989 | GET | `/department-management/departments/:id` | 200 |  |
| 990 | PATCH | `/department-management/departments/:id` | 200 |  |
| 994 | GET | `/department-management/members` | 200 |  |
| 995 | POST | `/department-management/members` | 409 | {"error":"Cannot add members to an archived department","code":"DEPT_MEMBER_DEPARTMENT_ARCHIVED","details":{"departmentId":"22222222-2222-4222-8222-222222222201"},"requestId":"6ffb4d49-aa8e-47b6-bfb4-ccc1ed24a201"} |
| 996 | GET | `/department-management/members/:id` | 404 | {"error":"Department member not found","code":"DEPT_MEMBER_NOT_FOUND","details":{"memberId":"5bd495f1-cf46-4305-b97e-b1cc88733116"},"requestId":"f2c151e1-168b-4638-b2c9-3432b60c37d4"} |
| 997 | PATCH | `/department-management/members/:id` | 404 | {"error":"Department member not found","code":"DEPT_MEMBER_NOT_FOUND","details":{"memberId":"5bd495f1-cf46-4305-b97e-b1cc88733116"},"requestId":"bef9451c-832f-4e78-af75-97eaf22aa1cb"} |
| 1001 | GET | `/department-management/objectives` | 200 |  |
| 1002 | POST | `/department-management/objectives` | 404 | {"error":"Department not found","code":"DEPT_DEPARTMENT_NOT_FOUND","details":{"departmentId":"22222222-2222-4222-8222-222222222201"},"requestId":"8f7ab83b-1abf-437e-bd8c-8a22eef89013"} |
| 1003 | GET | `/department-management/objectives/:id` | 404 | {"error":"Department objective not found","code":"DEPT_OBJECTIVE_NOT_FOUND","details":{"objectiveId":"5bd495f1-cf46-4305-b97e-b1cc88733116"},"requestId":"02b9f83c-7382-4d6e-98c9-5a9fc343b748"} |
| 1004 | PATCH | `/department-management/objectives/:id` | 404 | {"error":"Department objective not found","code":"DEPT_OBJECTIVE_NOT_FOUND","details":{"objectiveId":"5bd495f1-cf46-4305-b97e-b1cc88733116"},"requestId":"ce0513f7-bfe1-495b-941f-b241c2a601f6"} |
| 1008 | GET | `/department-management/responsibilities` | 200 |  |
| 1009 | POST | `/department-management/responsibilities` | 404 | {"error":"Department not found","code":"DEPT_DEPARTMENT_NOT_FOUND","details":{"departmentId":"22222222-2222-4222-8222-222222222201"},"requestId":"749a4133-37c5-42c1-8e18-c3f7d5a312dd"} |
| 1010 | GET | `/department-management/responsibilities/:id` | 404 | {"error":"Department responsibility not found","code":"DEPT_RESPONSIBILITY_NOT_FOUND","details":{"responsibilityId":"5bd495f1-cf46-4305-b97e-b1cc88733116"},"requestId":"b5bef3df-96c1-4003-8181-522b06ed7fa0"} |
| 1011 | PATCH | `/department-management/responsibilities/:id` | 404 | {"error":"Department responsibility not found","code":"DEPT_RESPONSIBILITY_NOT_FOUND","details":{"responsibilityId":"5bd495f1-cf46-4305-b97e-b1cc88733116"},"requestId":"6115bffd-fad7-4677-a0d7-64bb28288cf4"} |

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
| 1030 | POST | `/facilities-infrastructure-maintenance/bookings/:id/reject` | 422 | {"error":"Invalid bookings status transition","code":"FAC_BOOKINGS_INVALID_TRANSITION","details":{"from":"cancelled","to":"cancelled"},"requestId":"a49258b4-8fa7-4a8f-a008-68449aaa02a6"} |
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
| 1102 | GET | `/finance-budgets-club-expenditure/budgets/:id` | 404 | {"error":"Budgets not found","code":"FIN_BUDGETS_NOT_FOUND","details":{"budgetsId":"cbf6eb96-284c-4027-95ab-f945e5906ae8"},"requestId":"04603ce7-88f5-4d7b-b36d-5e47a480658e"} |
| 1103 | PATCH | `/finance-budgets-club-expenditure/budgets/:id` | 404 | {"error":"Budgets not found","code":"FIN_BUDGETS_NOT_FOUND","details":{"budgetsId":"cbf6eb96-284c-4027-95ab-f945e5906ae8"},"requestId":"9804037f-d413-469b-9328-3eb810c9beab"} |
| 1104 | POST | `/finance-budgets-club-expenditure/budgets/:id/approve` | 404 | {"error":"Budgets not found","code":"FIN_BUDGETS_NOT_FOUND","details":{"budgetsId":"cbf6eb96-284c-4027-95ab-f945e5906ae8"},"requestId":"430bcc66-e8fe-452c-916d-bc0548661bd7"} |
| 1105 | POST | `/finance-budgets-club-expenditure/budgets/:id/reject` | 404 | {"error":"Budgets not found","code":"FIN_BUDGETS_NOT_FOUND","details":{"budgetsId":"cbf6eb96-284c-4027-95ab-f945e5906ae8"},"requestId":"b407af6f-e74e-4ff1-8d22-78f0a7cf542b"} |
| 1109 | GET | `/finance-budgets-club-expenditure/expenditures` | 200 |  |
| 1110 | POST | `/finance-budgets-club-expenditure/expenditures` | 201 |  |
| 1111 | GET | `/finance-budgets-club-expenditure/expenditures/:id` | 200 |  |
| 1112 | PATCH | `/finance-budgets-club-expenditure/expenditures/:id` | 200 |  |
| 1116 | GET | `/finance-budgets-club-expenditure/expense-reports` | 200 |  |
| 1117 | POST | `/finance-budgets-club-expenditure/expense-reports` | 201 |  |
| 1118 | GET | `/finance-budgets-club-expenditure/expense-reports/:id` | 404 | {"error":"ExpenseReports not found","code":"FIN_EXPENSE_REPORTS_NOT_FOUND","details":{"expense_reportsId":"2c52f093-5098-4df0-bc94-7c86c72c9b0e"},"requestId":"ecfcb00f-a76f-4875-a47e-7f1db41d591c"} |
| 1119 | PATCH | `/finance-budgets-club-expenditure/expense-reports/:id` | 404 | {"error":"ExpenseReports not found","code":"FIN_EXPENSE_REPORTS_NOT_FOUND","details":{"expense_reportsId":"2c52f093-5098-4df0-bc94-7c86c72c9b0e"},"requestId":"f1011447-9201-44df-a47b-25c41da90eea"} |
| 1120 | POST | `/finance-budgets-club-expenditure/expense-reports/:id/approve` | 404 | {"error":"ExpenseReports not found","code":"FIN_EXPENSE_REPORTS_NOT_FOUND","details":{"expense_reportsId":"2c52f093-5098-4df0-bc94-7c86c72c9b0e"},"requestId":"226a131e-4288-4768-8c90-a0f2ffc2892d"} |
| 1121 | POST | `/finance-budgets-club-expenditure/expense-reports/:id/reject` | 404 | {"error":"ExpenseReports not found","code":"FIN_EXPENSE_REPORTS_NOT_FOUND","details":{"expense_reportsId":"2c52f093-5098-4df0-bc94-7c86c72c9b0e"},"requestId":"0fc2dece-8310-4c6e-a7ca-36098984fbdd"} |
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
| 1144 | POST | `/finance-budgets-club-expenditure/invoices/:id/reject` | 422 | {"error":"Invalid invoices status transition","code":"FIN_INVOICES_INVALID_TRANSITION","details":{"from":"approved","to":"approved"},"requestId":"f1b3b6d1-92d1-47ea-89cd-2b9896d52aba"} |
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
| 1182 | POST | `/fixture-matchweek-manager/kickoff-changes` | 404 | {"error":"Fixture not found","code":"FIIXT_FIXTURE_NOT_FOUND","details":{"fixtureId":"22222222-2222-4222-8222-222222222201"},"requestId":"4eb3a3c9-5395-48fd-b5e3-fc4bd54c0907"} |
| 1183 | GET | `/fixture-matchweek-manager/kickoff-changes/:id` | 200 |  |
| 1184 | PATCH | `/fixture-matchweek-manager/kickoff-changes/:id` | 200 |  |
| 1188 | GET | `/fixture-matchweek-manager/match-reports` | 200 |  |
| 1189 | POST | `/fixture-matchweek-manager/match-reports` | 404 | {"error":"Fixture not found","code":"FIIXT_FIXTURE_NOT_FOUND","details":{"fixtureId":"22222222-2222-4222-8222-222222222201"},"requestId":"d55e2394-6123-49d5-ab63-0a18806dea19"} |
| 1190 | GET | `/fixture-matchweek-manager/match-reports/:id` | 404 | {"error":"Match report not found","code":"FIIXT_MATCH_REPORT_NOT_FOUND","details":{"reportId":"642caa74-a559-4426-bbf7-d37755c5bbe7"},"requestId":"bbcb1271-bd9d-4eea-b0c7-3f3d085e91be"} |
| 1191 | PATCH | `/fixture-matchweek-manager/match-reports/:id` | 404 | {"error":"Match report not found","code":"FIIXT_MATCH_REPORT_NOT_FOUND","details":{"reportId":"642caa74-a559-4426-bbf7-d37755c5bbe7"},"requestId":"609a5bad-6026-43e9-9476-374d22fc6508"} |
| 1195 | GET | `/fixture-matchweek-manager/matchday-squads` | 200 |  |
| 1196 | POST | `/fixture-matchweek-manager/matchday-squads` | 404 | {"error":"Fixture not found","code":"FIIXT_FIXTURE_NOT_FOUND","details":{"fixtureId":"22222222-2222-4222-8222-222222222201"},"requestId":"35e2841c-d528-459e-9fbb-e506cf7c8327"} |
| 1197 | GET | `/fixture-matchweek-manager/matchday-squads/:id` | 404 | {"error":"Matchday squad selection not found","code":"FIIXT_MATCHDAY_SQUAD_NOT_FOUND","details":{"selectionId":"642caa74-a559-4426-bbf7-d37755c5bbe7"},"requestId":"5f0b5d2c-9823-429a-a940-648bb0bf9e87"} |
| 1198 | PATCH | `/fixture-matchweek-manager/matchday-squads/:id` | 404 | {"error":"Matchday squad selection not found","code":"FIIXT_MATCHDAY_SQUAD_NOT_FOUND","details":{"selectionId":"642caa74-a559-4426-bbf7-d37755c5bbe7"},"requestId":"d46b63e9-7d28-4b1f-a884-5f9eb69672d3"} |
| 1199 | POST | `/fixture-matchweek-manager/matchday-squads/:id/approve` | 404 | {"error":"Matchday squad selection not found","code":"FIIXT_MATCHDAY_SQUAD_NOT_FOUND","details":{"selectionId":"642caa74-a559-4426-bbf7-d37755c5bbe7"},"requestId":"cf844497-6216-41e0-96f9-2aedfa3f3503"} |
| 1200 | POST | `/fixture-matchweek-manager/matchday-squads/:id/reject` | 404 | {"error":"Matchday squad selection not found","code":"FIIXT_MATCHDAY_SQUAD_NOT_FOUND","details":{"selectionId":"642caa74-a559-4426-bbf7-d37755c5bbe7"},"requestId":"e80572f8-19da-44c8-881a-5bcaa896ec09"} |
| 1204 | GET | `/fixture-matchweek-manager/matchweek-tasks` | 200 |  |
| 1205 | POST | `/fixture-matchweek-manager/matchweek-tasks` | 404 | {"error":"Matchweek not found","code":"FIIXT_MATCHWEEK_NOT_FOUND","details":{"matchweekId":"22222222-2222-4222-8222-222222222201"},"requestId":"ddb00a4a-e913-488d-b4bf-06280435a898"} |
| 1206 | GET | `/fixture-matchweek-manager/matchweek-tasks/:id` | 200 |  |
| 1207 | PATCH | `/fixture-matchweek-manager/matchweek-tasks/:id` | 200 |  |
| 1211 | GET | `/fixture-matchweek-manager/matchweeks` | 200 |  |
| 1212 | POST | `/fixture-matchweek-manager/matchweeks` | 201 |  |
| 1213 | GET | `/fixture-matchweek-manager/matchweeks/:id` | 404 | {"error":"Matchweek not found","code":"FIIXT_MATCHWEEK_NOT_FOUND","details":{"matchweekId":"642caa74-a559-4426-bbf7-d37755c5bbe7"},"requestId":"8fc7257e-ab4a-4cc4-a870-7989f7c130c6"} |
| 1214 | PATCH | `/fixture-matchweek-manager/matchweeks/:id` | 404 | {"error":"Matchweek not found","code":"FIIXT_MATCHWEEK_NOT_FOUND","details":{"matchweekId":"642caa74-a559-4426-bbf7-d37755c5bbe7"},"requestId":"d7ff3f7f-c243-492b-a982-29907f100e49"} |

### injury-management-rehabilitation

| # | Method | Path | Status | Detail |
|---|---|---|---|---|
| 1221 | GET | `/injury-management-rehabilitation/assessments` | 200 |  |
| 1222 | POST | `/injury-management-rehabilitation/assessments` | 404 | {"error":"Injury record not found for assessment","code":"INJURY_ASSESSMENT_INJURY_NOT_FOUND","details":{"injuryId":"22222222-2222-4222-8222-222222222201"},"requestId":"63df2c75-f1f0-4664-b92f-1edd333e8a96"} |
| 1223 | GET | `/injury-management-rehabilitation/assessments/:id` | 200 |  |
| 1224 | PATCH | `/injury-management-rehabilitation/assessments/:id` | 200 |  |
| 1228 | GET | `/injury-management-rehabilitation/availability` | 200 |  |
| 1229 | POST | `/injury-management-rehabilitation/availability` | 422 | {"error":"Invalid availability status","code":"INJURY_AVAILABILITY_INVALID_STATUS","details":{"availabilityStatus":"demo availabilityStatus"},"requestId":"2f637411-3cbe-457c-8c38-f4b098366602"} |
| 1230 | GET | `/injury-management-rehabilitation/availability/:id` | 200 |  |
| 1231 | PATCH | `/injury-management-rehabilitation/availability/:id` | 200 |  |
| 1235 | GET | `/injury-management-rehabilitation/clearances` | 200 |  |
| 1236 | POST | `/injury-management-rehabilitation/clearances` | 404 | {"error":"Injury record not found for clearance","code":"INJURY_CLEARANCE_INJURY_NOT_FOUND","details":{"injuryId":"22222222-2222-4222-8222-222222222201"},"requestId":"9b59407e-f1d2-40e0-afde-8d678d23d61f"} |
| 1237 | GET | `/injury-management-rehabilitation/clearances/:id` | 200 |  |
| 1238 | PATCH | `/injury-management-rehabilitation/clearances/:id` | 422 | {"error":"Invalid clearance status transition","code":"INJURY_CLEARANCE_INVALID_TRANSITION","details":{"reason":"Decided clearances cannot be modified"},"requestId":"3c1b0c94-30e8-4338-a101-9eb3900199fc"} |
| 1239 | POST | `/injury-management-rehabilitation/clearances/:id/approve` | 422 | {"error":"Invalid clearance status transition","code":"INJURY_CLEARANCE_INVALID_TRANSITION","details":{"from":"cleared","to":"cleared"},"requestId":"c8f36c62-854e-4cf2-a679-e390a431c07f"} |
| 1240 | POST | `/injury-management-rehabilitation/clearances/:id/reject` | 422 | {"error":"Invalid clearance status transition","code":"INJURY_CLEARANCE_INVALID_TRANSITION","details":{"from":"cleared","to":"withheld"},"requestId":"1d08c82a-a8d1-4fee-bb43-b6440151af96"} |
| 1244 | GET | `/injury-management-rehabilitation/injuries` | 200 |  |
| 1245 | POST | `/injury-management-rehabilitation/injuries` | 201 |  |
| 1246 | GET | `/injury-management-rehabilitation/injuries/:id` | 200 |  |
| 1247 | PATCH | `/injury-management-rehabilitation/injuries/:id` | 200 |  |
| 1251 | GET | `/injury-management-rehabilitation/milestones` | 200 |  |
| 1252 | POST | `/injury-management-rehabilitation/milestones` | 404 | {"error":"Injury record not found for milestone","code":"INJURY_MILESTONE_INJURY_NOT_FOUND","details":{"injuryId":"22222222-2222-4222-8222-222222222201"},"requestId":"b2a695e1-3cfd-465b-a558-657e2c15a7b7"} |
| 1253 | GET | `/injury-management-rehabilitation/milestones/:id` | 200 |  |
| 1254 | PATCH | `/injury-management-rehabilitation/milestones/:id` | 200 |  |
| 1258 | GET | `/injury-management-rehabilitation/rehab-plans` | 200 |  |
| 1259 | POST | `/injury-management-rehabilitation/rehab-plans` | 404 | {"error":"Injury record not found for rehabilitation plan","code":"INJURY_REHAB_PLAN_INJURY_NOT_FOUND","details":{"injuryId":"22222222-2222-4222-8222-222222222201"},"requestId":"49479f7c-2a82-4f27-ae18-020211ebdbe0"} |
| 1260 | GET | `/injury-management-rehabilitation/rehab-plans/:id` | 200 |  |
| 1261 | PATCH | `/injury-management-rehabilitation/rehab-plans/:id` | 200 |  |
| 1265 | GET | `/injury-management-rehabilitation/rehab-sessions` | 200 |  |
| 1266 | POST | `/injury-management-rehabilitation/rehab-sessions` | 404 | {"error":"Rehabilitation plan not found for session","code":"INJURY_REHAB_SESSION_PLAN_NOT_FOUND","details":{"rehabPlanId":"22222222-2222-4222-8222-222222222201"},"requestId":"445d5734-64bc-4043-a330-87c3ab817a4f"} |
| 1267 | GET | `/injury-management-rehabilitation/rehab-sessions/:id` | 404 | {"error":"Rehabilitation session not found","code":"INJURY_REHAB_SESSION_NOT_FOUND","details":{"sessionId":"8b898507-32e6-4195-a574-c41f9d2b3701"},"requestId":"690106b6-2d15-4448-a19a-49701b90fa52"} |
| 1268 | PATCH | `/injury-management-rehabilitation/rehab-sessions/:id` | 404 | {"error":"Rehabilitation session not found","code":"INJURY_REHAB_SESSION_NOT_FOUND","details":{"sessionId":"8b898507-32e6-4195-a574-c41f9d2b3701"},"requestId":"bb9026f2-2294-43af-a84d-32fd599ad29a"} |
| 1272 | GET | `/injury-management-rehabilitation/reports` | 200 |  |
| 1273 | POST | `/injury-management-rehabilitation/reports` | 201 |  |
| 1274 | GET | `/injury-management-rehabilitation/reports/:id` | 200 |  |
| 1275 | PATCH | `/injury-management-rehabilitation/reports/:id` | 200 |  |
| 1279 | GET | `/injury-management-rehabilitation/return-to-training` | 200 |  |
| 1280 | POST | `/injury-management-rehabilitation/return-to-training` | 404 | {"error":"Injury record not found for return-to-training stage","code":"INJURY_RETURN_TO_TRAINING_INJURY_NOT_FOUND","details":{"injuryId":"22222222-2222-4222-8222-222222222201"},"requestId":"13f07607-e984-4bbc-b02f-7a9ac |
| 1281 | GET | `/injury-management-rehabilitation/return-to-training/:id` | 200 |  |
| 1282 | PATCH | `/injury-management-rehabilitation/return-to-training/:id` | 200 |  |
| 1286 | GET | `/injury-management-rehabilitation/staff-assignments` | 200 |  |
| 1287 | POST | `/injury-management-rehabilitation/staff-assignments` | 404 | {"error":"Injury record not found for staff assignment","code":"INJURY_STAFF_ASSIGNMENT_INJURY_NOT_FOUND","details":{"injuryId":"22222222-2222-4222-8222-222222222201"},"requestId":"de5b0330-40d2-4378-b59b-4a4473850e41"} |
| 1288 | GET | `/injury-management-rehabilitation/staff-assignments/:id` | 200 |  |
| 1289 | PATCH | `/injury-management-rehabilitation/staff-assignments/:id` | 200 |  |
| 1293 | GET | `/injury-management-rehabilitation/training-restrictions` | 200 |  |
| 1294 | POST | `/injury-management-rehabilitation/training-restrictions` | 201 |  |
| 1295 | GET | `/injury-management-rehabilitation/training-restrictions/:id` | 404 | {"error":"Training restriction not found","code":"INJURY_TRAINING_RESTRICTION_NOT_FOUND","details":{"restrictionId":"eb7b9606-d901-4236-8040-b61bbebe507a"},"requestId":"1dc94fe2-0fbb-43bc-9948-0e4bcc4166c9"} |
| 1296 | PATCH | `/injury-management-rehabilitation/training-restrictions/:id` | 404 | {"error":"Training restriction not found","code":"INJURY_TRAINING_RESTRICTION_NOT_FOUND","details":{"restrictionId":"eb7b9606-d901-4236-8040-b61bbebe507a"},"requestId":"92a52661-27ac-4345-b21a-9bbd04de7896"} |
| 1300 | GET | `/injury-management-rehabilitation/treatment-plans` | 200 |  |
| 1301 | POST | `/injury-management-rehabilitation/treatment-plans` | 404 | {"error":"Injury record not found for treatment plan","code":"INJURY_TREATMENT_PLAN_INJURY_NOT_FOUND","details":{"injuryId":"22222222-2222-4222-8222-222222222201"},"requestId":"ca1171d4-5953-4508-9015-dafbc49840ec"} |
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
| 1342 | POST | `/kit-equipment-management/orders/:id/approve` | 422 | {"error":"Invalid orders status transition","code":"KIT_ORDERS_INVALID_TRANSITION","details":{"from":"requested","to":"requested"},"requestId":"c704c0fa-7a8f-44a3-90d2-399b0c918817"} |
| 1343 | POST | `/kit-equipment-management/orders/:id/reject` | 422 | {"error":"Invalid orders status transition","code":"KIT_ORDERS_INVALID_TRANSITION","details":{"from":"requested","to":"requested"},"requestId":"a7e49bc8-5e73-4e42-813b-961f33b7795a"} |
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
| 1394 | GET | `/match-officials-competition-administration/competition-rules/:id` | 404 | {"error":"CompetitionRules not found","code":"COMP_COMPETITION_RULES_NOT_FOUND","details":{"competition_rulesId":"a28b15df-ee5c-42cd-91bb-7fe674efc8ab"},"requestId":"b6ab485e-be29-4179-89f1-cec8681deea9"} |
| 1395 | PATCH | `/match-officials-competition-administration/competition-rules/:id` | 404 | {"error":"CompetitionRules not found","code":"COMP_COMPETITION_RULES_NOT_FOUND","details":{"competition_rulesId":"a28b15df-ee5c-42cd-91bb-7fe674efc8ab"},"requestId":"3c4a5f06-cf35-4f8b-b3cd-7a2b3d177841"} |
| 1396 | POST | `/match-officials-competition-administration/competition-rules/:id/approve` | 404 | {"error":"CompetitionRules not found","code":"COMP_COMPETITION_RULES_NOT_FOUND","details":{"competition_rulesId":"a28b15df-ee5c-42cd-91bb-7fe674efc8ab"},"requestId":"381d1fba-2dbc-441a-9dd9-f608a62902fb"} |
| 1397 | POST | `/match-officials-competition-administration/competition-rules/:id/reject` | 404 | {"error":"CompetitionRules not found","code":"COMP_COMPETITION_RULES_NOT_FOUND","details":{"competition_rulesId":"a28b15df-ee5c-42cd-91bb-7fe674efc8ab"},"requestId":"03223d55-1453-40ef-a02b-7a68c5cb1e89"} |
| 1401 | GET | `/match-officials-competition-administration/correspondence` | 200 |  |
| 1402 | POST | `/match-officials-competition-administration/correspondence` | 201 |  |
| 1403 | GET | `/match-officials-competition-administration/correspondence/:id` | 200 |  |
| 1404 | PATCH | `/match-officials-competition-administration/correspondence/:id` | 200 |  |
| 1408 | GET | `/match-officials-competition-administration/deadlines` | 200 |  |
| 1409 | POST | `/match-officials-competition-administration/deadlines` | 201 |  |
| 1410 | GET | `/match-officials-competition-administration/deadlines/:id` | 404 | {"error":"Deadlines not found","code":"COMP_DEADLINES_NOT_FOUND","details":{"deadlinesId":"ceb597e3-9e59-4586-895c-6fc2798ff165"},"requestId":"e73b618b-5c37-4dd5-996f-216885350a03"} |
| 1411 | PATCH | `/match-officials-competition-administration/deadlines/:id` | 404 | {"error":"Deadlines not found","code":"COMP_DEADLINES_NOT_FOUND","details":{"deadlinesId":"ceb597e3-9e59-4586-895c-6fc2798ff165"},"requestId":"c57786cb-bdca-4037-92ce-a84efd89ad06"} |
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
| 1438 | GET | `/match-officials-competition-administration/match-officials/:id` | 404 | {"error":"MatchOfficials not found","code":"COMP_MATCH_OFFICIALS_NOT_FOUND","details":{"match_officialsId":"795ca9db-a33b-4374-8642-6933c76efdf3"},"requestId":"2fa240cb-fe35-4f6e-a6aa-6b822d29b5ae"} |
| 1439 | PATCH | `/match-officials-competition-administration/match-officials/:id` | 404 | {"error":"MatchOfficials not found","code":"COMP_MATCH_OFFICIALS_NOT_FOUND","details":{"match_officialsId":"795ca9db-a33b-4374-8642-6933c76efdf3"},"requestId":"93a65056-033b-495e-8cb9-4dddedfa8d0e"} |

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
| 1646 | POST | `/medical-performance-coordination/treatment-rooms` | 422 | {"error":"Treatment room booking end must be after its start","code":"MEDP_TREATMENT_ROOM_INVALID_WINDOW","details":{"startsAt":"2026-12-12T15:00:00Z","endsAt":"2026-12-12T15:00:00Z"},"requestId":"208fb05e-d204-43c7-b7eb |
| 1647 | GET | `/medical-performance-coordination/treatment-rooms/:id` | 404 | {"error":"Treatment room booking not found","code":"MEDP_TREATMENT_ROOM_NOT_FOUND","details":{"bookingId":"fa374cfc-97da-4552-8065-b9a14ca93a14"},"requestId":"4514a53d-1a53-40c6-89c9-0974d68ff858"} |
| 1648 | PATCH | `/medical-performance-coordination/treatment-rooms/:id` | 404 | {"error":"Treatment room booking not found","code":"MEDP_TREATMENT_ROOM_NOT_FOUND","details":{"bookingId":"fa374cfc-97da-4552-8065-b9a14ca93a14"},"requestId":"65b60540-f816-4967-b177-af1bfb1cbf55"} |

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
| 1695 | POST | `/nutrition-catering-management/menus/:id/reject` | 422 | {"error":"Invalid menus status transition","code":"NUTR_MENUS_INVALID_TRANSITION","details":{"from":"approved","to":"approved"},"requestId":"30c5d4e2-01ee-456c-a8f6-8f33043f710a"} |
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
| 1722 | POST | `/player-discipline-fines-behaviour-management/appeals/:id/approve` | 422 | {"error":"Invalid appeals status transition","code":"DISC_APPEALS_INVALID_TRANSITION","details":{"from":"submitted","to":"submitted"},"requestId":"19b27b20-f1d8-4eaf-a691-9ce27726c7fa"} |
| 1723 | POST | `/player-discipline-fines-behaviour-management/appeals/:id/reject` | 422 | {"error":"Invalid appeals status transition","code":"DISC_APPEALS_INVALID_TRANSITION","details":{"from":"submitted","to":"submitted"},"requestId":"e23e8bff-39af-481e-bc17-7140b31547aa"} |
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
| 1762 | POST | `/player-discipline-fines-behaviour-management/policies/:id/reject` | 422 | {"error":"Invalid policies status transition","code":"DISC_POLICIES_INVALID_TRANSITION","details":{"from":"active","to":"active"},"requestId":"625ea234-9f9b-4947-840a-e843b42e750d"} |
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
| 1782 | GET | `/player-discipline-fines-behaviour-management/sanctions/:id` | 404 | {"error":"Sanctions not found","code":"DISC_SANCTIONS_NOT_FOUND","details":{"sanctionsId":"e15ff74a-8563-4758-9c04-66186b2b77f4"},"requestId":"edfb9a34-6ec0-4024-b6f7-2067ff11d1bd"} |
| 1783 | PATCH | `/player-discipline-fines-behaviour-management/sanctions/:id` | 404 | {"error":"Sanctions not found","code":"DISC_SANCTIONS_NOT_FOUND","details":{"sanctionsId":"e15ff74a-8563-4758-9c04-66186b2b77f4"},"requestId":"b9d2b76a-3384-4a63-8b86-c42b4570c713"} |
| 1784 | POST | `/player-discipline-fines-behaviour-management/sanctions/:id/approve` | 404 | {"error":"Sanctions not found","code":"DISC_SANCTIONS_NOT_FOUND","details":{"sanctionsId":"e15ff74a-8563-4758-9c04-66186b2b77f4"},"requestId":"c7187676-1e75-4c56-9fa7-e044f5e3ae9a"} |
| 1785 | POST | `/player-discipline-fines-behaviour-management/sanctions/:id/reject` | 404 | {"error":"Sanctions not found","code":"DISC_SANCTIONS_NOT_FOUND","details":{"sanctionsId":"e15ff74a-8563-4758-9c04-66186b2b77f4"},"requestId":"aaed51f4-60e7-4ef2-af0c-3ebb3532bf78"} |

### player-performance-sports-science

| # | Method | Path | Status | Detail |
|---|---|---|---|---|
| 1792 | GET | `/player-performance-sports-science/fitness-results` | 200 |  |
| 1793 | POST | `/player-performance-sports-science/fitness-results` | 404 | {"error":"Referenced fitness test not found","code":"PERF_FITNESS_RESULT_TEST_NOT_FOUND","details":{"testId":"22222222-2222-4222-8222-222222222201"},"requestId":"c9a179a6-30a0-4257-8b82-ed54ba3587cd"} |
| 1794 | GET | `/player-performance-sports-science/fitness-results/:id` | 404 | {"error":"Fitness result not found","code":"PERF_FITNESS_RESULT_NOT_FOUND","details":{"fitnessResultId":"d79ca3a7-e4ac-4b60-84cc-2f68d0a88b0b"},"requestId":"69867121-d72a-4ea3-a2aa-0d79c79b68eb"} |
| 1795 | PATCH | `/player-performance-sports-science/fitness-results/:id` | 404 | {"error":"Fitness result not found","code":"PERF_FITNESS_RESULT_NOT_FOUND","details":{"fitnessResultId":"d79ca3a7-e4ac-4b60-84cc-2f68d0a88b0b"},"requestId":"d3eaf69f-cd8c-42bf-bee2-3df7f81236fd"} |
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
| 1881 | GET | `/player-pr-personal-branding-reputation/brand-profiles/:id` | 404 | {"error":"BrandProfiles not found","code":"PPR_BRAND_PROFILES_NOT_FOUND","details":{"brand_profilesId":"2c2191ec-428b-4bbd-a91a-103b169902df"},"requestId":"7004e906-5329-4954-b2f6-259c44a53db8"} |
| 1882 | PATCH | `/player-pr-personal-branding-reputation/brand-profiles/:id` | 404 | {"error":"BrandProfiles not found","code":"PPR_BRAND_PROFILES_NOT_FOUND","details":{"brand_profilesId":"2c2191ec-428b-4bbd-a91a-103b169902df"},"requestId":"f7296c13-ed47-4e89-8141-77266daaf5cc"} |
| 1886 | GET | `/player-pr-personal-branding-reputation/briefings` | 200 |  |
| 1887 | POST | `/player-pr-personal-branding-reputation/briefings` | 201 |  |
| 1888 | GET | `/player-pr-personal-branding-reputation/briefings/:id` | 200 |  |
| 1889 | PATCH | `/player-pr-personal-branding-reputation/briefings/:id` | 200 |  |
| 1893 | GET | `/player-pr-personal-branding-reputation/content-calendar` | 200 |  |
| 1894 | POST | `/player-pr-personal-branding-reputation/content-calendar` | 201 |  |
| 1895 | GET | `/player-pr-personal-branding-reputation/content-calendar/:id` | 200 |  |
| 1896 | PATCH | `/player-pr-personal-branding-reputation/content-calendar/:id` | 200 |  |
| 1897 | POST | `/player-pr-personal-branding-reputation/content-calendar/:id/approve` | 200 |  |
| 1898 | POST | `/player-pr-personal-branding-reputation/content-calendar/:id/reject` | 422 | {"error":"Invalid content-calendar status transition","code":"PPR_CONTENT_CALENDAR_INVALID_TRANSITION","details":{"from":"approved","to":"approved"},"requestId":"37b10673-e4fb-4c07-979b-b1b47983e02b"} |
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
| 1918 | GET | `/player-pr-personal-branding-reputation/media-requests/:id` | 404 | {"error":"MediaRequests not found","code":"PPR_MEDIA_REQUESTS_NOT_FOUND","details":{"media_requestsId":"8b3b4047-67b3-476a-a45f-ad6cdb14c824"},"requestId":"545209d4-4ee2-4153-80ed-de9284afde45"} |
| 1919 | PATCH | `/player-pr-personal-branding-reputation/media-requests/:id` | 404 | {"error":"MediaRequests not found","code":"PPR_MEDIA_REQUESTS_NOT_FOUND","details":{"media_requestsId":"8b3b4047-67b3-476a-a45f-ad6cdb14c824"},"requestId":"0fe018dc-13ac-4ef7-964d-af5ab8c4a47d"} |
| 1920 | POST | `/player-pr-personal-branding-reputation/media-requests/:id/approve` | 404 | {"error":"MediaRequests not found","code":"PPR_MEDIA_REQUESTS_NOT_FOUND","details":{"media_requestsId":"8b3b4047-67b3-476a-a45f-ad6cdb14c824"},"requestId":"d10fb21c-a122-4f75-a50c-78ae2efc6e0f"} |
| 1921 | POST | `/player-pr-personal-branding-reputation/media-requests/:id/reject` | 404 | {"error":"MediaRequests not found","code":"PPR_MEDIA_REQUESTS_NOT_FOUND","details":{"media_requestsId":"8b3b4047-67b3-476a-a45f-ad6cdb14c824"},"requestId":"01fa33a0-3970-42cc-8f9d-3c857117589b"} |
| 1925 | GET | `/player-pr-personal-branding-reputation/media-training` | 200 |  |
| 1926 | POST | `/player-pr-personal-branding-reputation/media-training` | 201 |  |
| 1927 | GET | `/player-pr-personal-branding-reputation/media-training/:id` | 404 | {"error":"MediaTraining not found","code":"PPR_MEDIA_TRAINING_NOT_FOUND","details":{"media_trainingId":"8b3b4047-67b3-476a-a45f-ad6cdb14c824"},"requestId":"abaafdae-a942-4e84-baf3-3f5e87228bc7"} |
| 1928 | PATCH | `/player-pr-personal-branding-reputation/media-training/:id` | 404 | {"error":"MediaTraining not found","code":"PPR_MEDIA_TRAINING_NOT_FOUND","details":{"media_trainingId":"8b3b4047-67b3-476a-a45f-ad6cdb14c824"},"requestId":"0f2b4bce-5a32-43fd-a336-ead1c57741bd"} |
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
| 1951 | POST | `/player-pr-personal-branding-reputation/statements/:id/reject` | 422 | {"error":"Invalid statements status transition","code":"PPR_STATEMENTS_INVALID_TRANSITION","details":{"from":"approved","to":"approved"},"requestId":"1cfa0b29-f340-442a-9624-5dbbac850694"} |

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
| 2044 | GET | `/player-relations-management/surveys/:id` | 404 | {"error":"Surveys not found","code":"REL_SURVEYS_NOT_FOUND","details":{"surveysId":"76963a00-df69-49d0-9288-a28273205eee"},"requestId":"20ca92ef-b054-4081-97b4-7a1d76ff607c"} |
| 2045 | PATCH | `/player-relations-management/surveys/:id` | 404 | {"error":"Surveys not found","code":"REL_SURVEYS_NOT_FOUND","details":{"surveysId":"76963a00-df69-49d0-9288-a28273205eee"},"requestId":"b0870c4c-8925-4364-88ed-dab42ac9c486"} |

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
| 2124 | GET | `/player-welfare-personal-support/support-requests/:id` | 404 | {"error":"SupportRequests not found","code":"WELF_SUPPORT_REQUESTS_NOT_FOUND","details":{"support_requestsId":"89c0332d-37d0-4298-8724-2bca9fd85684"},"requestId":"dbf7947a-6dfe-4c2a-90a6-09e7bba50814"} |
| 2125 | PATCH | `/player-welfare-personal-support/support-requests/:id` | 404 | {"error":"SupportRequests not found","code":"WELF_SUPPORT_REQUESTS_NOT_FOUND","details":{"support_requestsId":"89c0332d-37d0-4298-8724-2bca9fd85684"},"requestId":"53c0538f-4900-4278-ba05-d12eb5008cf2"} |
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
| 2186 | GET | `/recruitment-scouting-talent-identification/scouting-reports/:id` | 404 | {"error":"ScoutingReports not found","code":"RECRUIT_SCOUTING_REPORTS_NOT_FOUND","details":{"scouting_reportsId":"0285b471-968d-47a2-80de-008eea2d7c53"},"requestId":"81d86712-5325-4885-b8e7-17fba084383d"} |
| 2187 | PATCH | `/recruitment-scouting-talent-identification/scouting-reports/:id` | 404 | {"error":"ScoutingReports not found","code":"RECRUIT_SCOUTING_REPORTS_NOT_FOUND","details":{"scouting_reportsId":"0285b471-968d-47a2-80de-008eea2d7c53"},"requestId":"3a887e05-649b-4703-ac34-ba3d31ad9f9f"} |
| 2188 | POST | `/recruitment-scouting-talent-identification/scouting-reports/:id/submit` | 404 | {"error":"ScoutingReports not found","code":"RECRUIT_SCOUTING_REPORTS_NOT_FOUND","details":{"scouting_reportsId":"0285b471-968d-47a2-80de-008eea2d7c53"},"requestId":"b159322d-6994-4c64-b73f-e0675b561c78"} |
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
| 2329 | POST | `/squad-player-coordination/availability` | 400 | {"error":"Unknown availability status: demo availabilityStatus","code":"SQUAD_VALIDATION_ERROR","requestId":"58c21e66-beac-4ab4-a32b-cb0af207df7e"} |
| 2330 | GET | `/squad-player-coordination/availability/:id` | 404 | {"error":"Availability record not found","code":"SQUAD_AVAILABILITY_NOT_FOUND","details":{"availabilityId":"c66212a2-0bbc-4eff-aae1-1df796ba052e"},"requestId":"15021254-6cff-4d9e-9420-37e08044e094"} |
| 2331 | PATCH | `/squad-player-coordination/availability/:id` | 404 | {"error":"Availability record not found","code":"SQUAD_AVAILABILITY_NOT_FOUND","details":{"availabilityId":"c66212a2-0bbc-4eff-aae1-1df796ba052e"},"requestId":"45c081c6-beab-4bb4-b955-69017e2eeefa"} |
| 2335 | GET | `/squad-player-coordination/calendars` | 200 |  |
| 2336 | POST | `/squad-player-coordination/calendars` | 404 | {"error":"Player not found","code":"SQUAD_CALENDAR_PLAYER_NOT_FOUND","details":{"playerId":"22222222-2222-4222-8222-222222222201"},"requestId":"4be1ca92-7a60-4b2a-82f6-857ff20b1103"} |
| 2337 | GET | `/squad-player-coordination/calendars/:id` | 404 | {"error":"Calendar entry not found","code":"SQUAD_CALENDAR_NOT_FOUND","details":{"entryId":"c66212a2-0bbc-4eff-aae1-1df796ba052e"},"requestId":"fdd23601-f930-46cd-9f15-15a114247bfd"} |
| 2338 | PATCH | `/squad-player-coordination/calendars/:id` | 404 | {"error":"Calendar entry not found","code":"SQUAD_CALENDAR_NOT_FOUND","details":{"entryId":"c66212a2-0bbc-4eff-aae1-1df796ba052e"},"requestId":"b32ce716-df49-4759-96ba-04a6d6c8ff43"} |
| 2342 | GET | `/squad-player-coordination/emergency-contacts` | 200 |  |
| 2343 | POST | `/squad-player-coordination/emergency-contacts` | 404 | {"error":"Player not found","code":"SQUAD_EMERGENCY_CONTACT_PLAYER_NOT_FOUND","details":{"playerId":"22222222-2222-4222-8222-222222222201"},"requestId":"db15663e-1819-483c-b614-7a29c38acd8f"} |
| 2344 | GET | `/squad-player-coordination/emergency-contacts/:id` | 404 | {"error":"Emergency contact not found","code":"SQUAD_EMERGENCY_CONTACT_NOT_FOUND","details":{"contactId":"c66212a2-0bbc-4eff-aae1-1df796ba052e"},"requestId":"f06534ad-464b-4adc-b0a0-8f315f8b0258"} |
| 2345 | PATCH | `/squad-player-coordination/emergency-contacts/:id` | 404 | {"error":"Emergency contact not found","code":"SQUAD_EMERGENCY_CONTACT_NOT_FOUND","details":{"contactId":"c66212a2-0bbc-4eff-aae1-1df796ba052e"},"requestId":"8fc7dd84-54a0-4a83-bf83-2579d2df2f80"} |
| 2349 | GET | `/squad-player-coordination/memberships` | 200 |  |
| 2350 | POST | `/squad-player-coordination/memberships` | 404 | {"error":"Squad not found","code":"SQUAD_NOT_FOUND","details":{"squadId":"22222222-2222-4222-8222-222222222201"},"requestId":"74836634-403d-471d-bc13-bda231156d96"} |
| 2351 | GET | `/squad-player-coordination/memberships/:id` | 200 |  |
| 2352 | PATCH | `/squad-player-coordination/memberships/:id` | 200 |  |
| 2356 | GET | `/squad-player-coordination/onboarding-tasks` | 200 |  |
| 2357 | POST | `/squad-player-coordination/onboarding-tasks` | 404 | {"error":"Player not found","code":"SQUAD_ONBOARDING_TASK_PLAYER_NOT_FOUND","details":{"playerId":"22222222-2222-4222-8222-222222222201"},"requestId":"797eee0e-76e6-4184-a5df-e7e832b2c10e"} |
| 2358 | GET | `/squad-player-coordination/onboarding-tasks/:id` | 404 | {"error":"Onboarding task not found","code":"SQUAD_ONBOARDING_TASK_NOT_FOUND","details":{"taskId":"c66212a2-0bbc-4eff-aae1-1df796ba052e"},"requestId":"6e40a761-4a0b-4a5f-9cef-461467d91085"} |
| 2359 | PATCH | `/squad-player-coordination/onboarding-tasks/:id` | 404 | {"error":"Onboarding task not found","code":"SQUAD_ONBOARDING_TASK_NOT_FOUND","details":{"taskId":"c66212a2-0bbc-4eff-aae1-1df796ba052e"},"requestId":"a3b48c84-1109-4e1c-af50-8c03413ab159"} |
| 2363 | GET | `/squad-player-coordination/players` | 200 |  |
| 2364 | POST | `/squad-player-coordination/players` | 201 |  |
| 2365 | GET | `/squad-player-coordination/players/:id` | 200 |  |
| 2366 | PATCH | `/squad-player-coordination/players/:id` | 200 |  |
| 2370 | GET | `/squad-player-coordination/selections` | 200 |  |
| 2371 | POST | `/squad-player-coordination/selections` | 404 | {"error":"Player not found","code":"SQUAD_SELECTION_PLAYER_NOT_FOUND","details":{"playerId":"22222222-2222-4222-8222-222222222201"},"requestId":"b0de41de-1b0b-4e89-b202-85166443a5f3"} |
| 2372 | GET | `/squad-player-coordination/selections/:id` | 404 | {"error":"Squad selection not found","code":"SQUAD_SELECTION_NOT_FOUND","details":{"selectionId":"c66212a2-0bbc-4eff-aae1-1df796ba052e"},"requestId":"e6c8b52f-2e37-499a-9713-5305f50a55f4"} |
| 2373 | PATCH | `/squad-player-coordination/selections/:id` | 404 | {"error":"Squad selection not found","code":"SQUAD_SELECTION_NOT_FOUND","details":{"selectionId":"c66212a2-0bbc-4eff-aae1-1df796ba052e"},"requestId":"7ce197bd-b35f-4789-aaa4-cbb290c4d4f4"} |
| 2374 | POST | `/squad-player-coordination/selections/:id/approve` | 404 | {"error":"Squad selection not found","code":"SQUAD_SELECTION_NOT_FOUND","details":{"selectionId":"c66212a2-0bbc-4eff-aae1-1df796ba052e"},"requestId":"0bdfdcc6-3e1f-4516-9dca-31baf05685ca"} |
| 2375 | POST | `/squad-player-coordination/selections/:id/reject` | 404 | {"error":"Squad selection not found","code":"SQUAD_SELECTION_NOT_FOUND","details":{"selectionId":"c66212a2-0bbc-4eff-aae1-1df796ba052e"},"requestId":"d24e2503-0f19-4e87-9776-bb03d7417cb8"} |
| 2379 | GET | `/squad-player-coordination/squads` | 200 |  |
| 2380 | POST | `/squad-player-coordination/squads` | 409 | {"error":"A squad with this name already exists for the season","code":"SQUAD_DUPLICATE","details":{"name":"demo name","season":"demo season"},"requestId":"048bc441-0539-418d-9182-45a9dba0bb3e"} |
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
| 2488 | POST | `/suspension-player-eligibility-management/appeals` | 404 | {"error":"Suspension not found","code":"ELIG_SUSPENSION_NOT_FOUND","details":{"suspensionId":"22222222-2222-4222-8222-222222222201"},"requestId":"14ffacf4-6f85-4ea0-ae42-3995d4ca8c5d"} |
| 2489 | GET | `/suspension-player-eligibility-management/appeals/:id` | 200 |  |
| 2490 | PATCH | `/suspension-player-eligibility-management/appeals/:id` | 200 |  |
| 2494 | GET | `/suspension-player-eligibility-management/card-events` | 200 |  |
| 2495 | POST | `/suspension-player-eligibility-management/card-events` | 400 | {"error":"Unknown card type: demo cardType","code":"ELIG_VALIDATION_ERROR","requestId":"620edde8-a2fb-447c-bdc9-7399d54d027b"} |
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
| 2513 | POST | `/suspension-player-eligibility-management/internal-restrictions/:id/reject` | 422 | {"error":"Invalid internal restriction status transition","code":"ELIG_INTERNAL_RESTRICTION_INVALID_TRANSITION","details":{"from":"approved","to":"rejected"},"requestId":"eba49dd5-b969-4b65-b472-1b1ac051b91f"} |
| 2517 | GET | `/suspension-player-eligibility-management/reports` | 200 |  |
| 2518 | POST | `/suspension-player-eligibility-management/reports` | 201 |  |
| 2519 | GET | `/suspension-player-eligibility-management/reports/:id` | 200 |  |
| 2520 | PATCH | `/suspension-player-eligibility-management/reports/:id` | 200 |  |
| 2524 | GET | `/suspension-player-eligibility-management/squad-alerts` | 200 |  |
| 2525 | POST | `/suspension-player-eligibility-management/squad-alerts` | 409 | {"error":"An open squad alert already exists for this fixture and player","code":"ELIG_SQUAD_ALERT_DUPLICATE","details":{"fixtureId":"22222222-2222-4222-8222-222222222201","playerId":"22222222-2222-4222-8222-222222222201 |
| 2526 | GET | `/suspension-player-eligibility-management/squad-alerts/:id` | 200 |  |
| 2527 | PATCH | `/suspension-player-eligibility-management/squad-alerts/:id` | 200 |  |
| 2531 | GET | `/suspension-player-eligibility-management/suspension-matches` | 200 |  |
| 2532 | POST | `/suspension-player-eligibility-management/suspension-matches` | 404 | {"error":"Suspension not found","code":"ELIG_SUSPENSION_NOT_FOUND","details":{"suspensionId":"22222222-2222-4222-8222-222222222201"},"requestId":"1323bed7-9930-49ad-94d6-dd91a3a41652"} |
| 2533 | GET | `/suspension-player-eligibility-management/suspension-matches/:id` | 200 |  |
| 2534 | PATCH | `/suspension-player-eligibility-management/suspension-matches/:id` | 200 |  |
| 2538 | GET | `/suspension-player-eligibility-management/suspensions` | 200 |  |
| 2539 | POST | `/suspension-player-eligibility-management/suspensions` | 201 |  |
| 2540 | GET | `/suspension-player-eligibility-management/suspensions/:id` | 404 | {"error":"Suspension not found","code":"ELIG_SUSPENSION_NOT_FOUND","details":{"suspensionId":"42dab1ca-03e7-4157-a876-1e77b8692e0a"},"requestId":"95bd799e-5194-40c7-9845-5908325c2dc9"} |
| 2541 | PATCH | `/suspension-player-eligibility-management/suspensions/:id` | 404 | {"error":"Suspension not found","code":"ELIG_SUSPENSION_NOT_FOUND","details":{"suspensionId":"42dab1ca-03e7-4157-a876-1e77b8692e0a"},"requestId":"3294aa22-84b4-463f-a243-742ed742789e"} |
| 2545 | GET | `/suspension-player-eligibility-management/threshold-rules` | 200 |  |
| 2546 | POST | `/suspension-player-eligibility-management/threshold-rules` | 409 | {"error":"An active threshold rule already exists for this competition version","code":"ELIG_THRESHOLD_RULE_VERSION_CONFLICT","details":{"competition":"demo competition","ruleVersion":"demo ruleVersion"},"requestId":"08b |
| 2547 | GET | `/suspension-player-eligibility-management/threshold-rules/:id` | 200 |  |
| 2548 | PATCH | `/suspension-player-eligibility-management/threshold-rules/:id` | 422 | {"error":"Invalid threshold rule status transition","code":"ELIG_THRESHOLD_RULE_INVALID_TRANSITION","details":{"reason":"Threshold rule is active"},"requestId":"d16a6365-aa62-4af1-9d9d-e718fff49f98"} |
| 2549 | POST | `/suspension-player-eligibility-management/threshold-rules/:id/approve` | 422 | {"error":"Invalid threshold rule status transition","code":"ELIG_THRESHOLD_RULE_INVALID_TRANSITION","details":{"from":"active","to":"active"},"requestId":"f89277f0-ae11-425c-82ea-eeef9d62c97f"} |
| 2550 | POST | `/suspension-player-eligibility-management/threshold-rules/:id/reject` | 422 | {"error":"Invalid threshold rule status transition","code":"ELIG_THRESHOLD_RULE_INVALID_TRANSITION","details":{"from":"active","to":"rejected"},"requestId":"fce003f8-feb5-4fb0-bd88-ccb51a4a262d"} |

### tactical-strategy-decision-management

| # | Method | Path | Status | Detail |
|---|---|---|---|---|
| 2557 | GET | `/tactical-strategy-decision-management/decision-options` | 200 |  |
| 2558 | POST | `/tactical-strategy-decision-management/decision-options` | 404 | {"error":"Decision not found","code":"TACT_DECISION_NOT_FOUND","details":{"decisionId":"22222222-2222-4222-8222-222222222201"},"requestId":"80414340-4e4d-4712-a4e6-57da14b0f8a0"} |
| 2559 | GET | `/tactical-strategy-decision-management/decision-options/:id` | 404 | {"error":"Decision option not found","code":"TACT_DECISION_OPTION_NOT_FOUND","details":{"optionId":"72b7f4f4-c074-4769-bd02-415e95358b27"},"requestId":"67cc9492-6023-4b9a-b629-37ac4ed889b6"} |
| 2560 | PATCH | `/tactical-strategy-decision-management/decision-options/:id` | 404 | {"error":"Decision option not found","code":"TACT_DECISION_OPTION_NOT_FOUND","details":{"optionId":"72b7f4f4-c074-4769-bd02-415e95358b27"},"requestId":"d04d260b-fec3-4ddb-b575-2d836a305338"} |
| 2564 | GET | `/tactical-strategy-decision-management/decisions` | 200 |  |
| 2565 | POST | `/tactical-strategy-decision-management/decisions` | 201 |  |
| 2566 | GET | `/tactical-strategy-decision-management/decisions/:id` | 200 |  |
| 2567 | PATCH | `/tactical-strategy-decision-management/decisions/:id` | 200 |  |
| 2568 | POST | `/tactical-strategy-decision-management/decisions/:id/approve` | 200 |  |
| 2569 | POST | `/tactical-strategy-decision-management/decisions/:id/reject` | 422 | {"error":"Invalid decision status transition","code":"TACT_DECISION_INVALID_TRANSITION","details":{"from":"approved","to":"rejected"},"requestId":"4c75e422-6bef-49dc-9b2e-452e9175d133"} |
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
| 2590 | POST | `/tactical-strategy-decision-management/lineups` | 404 | {"error":"Game plan not found","code":"TACT_GAME_PLAN_NOT_FOUND","details":{"gamePlanId":"22222222-2222-4222-8222-222222222201"},"requestId":"e1ca4752-adcd-4bcc-8e42-ba9d5bbbb598"} |
| 2591 | GET | `/tactical-strategy-decision-management/lineups/:id` | 404 | {"error":"Lineup not found","code":"TACT_LINEUP_NOT_FOUND","details":{"lineupId":"72b7f4f4-c074-4769-bd02-415e95358b27"},"requestId":"6d6da359-18cf-49a6-917f-6d843960d5a7"} |
| 2592 | PATCH | `/tactical-strategy-decision-management/lineups/:id` | 404 | {"error":"Lineup not found","code":"TACT_LINEUP_NOT_FOUND","details":{"lineupId":"72b7f4f4-c074-4769-bd02-415e95358b27"},"requestId":"95db3ea8-7ee9-41b9-be61-5a2e4275627a"} |
| 2593 | POST | `/tactical-strategy-decision-management/lineups/:id/approve` | 404 | {"error":"Lineup not found","code":"TACT_LINEUP_NOT_FOUND","details":{"lineupId":"72b7f4f4-c074-4769-bd02-415e95358b27"},"requestId":"57bf3437-4174-4ae0-8d37-33a6f98fdf08"} |
| 2594 | POST | `/tactical-strategy-decision-management/lineups/:id/reject` | 404 | {"error":"Lineup not found","code":"TACT_LINEUP_NOT_FOUND","details":{"lineupId":"72b7f4f4-c074-4769-bd02-415e95358b27"},"requestId":"4359d231-7ca2-43fc-8090-fbd1d7963d97"} |
| 2598 | GET | `/tactical-strategy-decision-management/opposition-analyses` | 200 |  |
| 2599 | POST | `/tactical-strategy-decision-management/opposition-analyses` | 201 |  |
| 2600 | GET | `/tactical-strategy-decision-management/opposition-analyses/:id` | 200 |  |
| 2601 | PATCH | `/tactical-strategy-decision-management/opposition-analyses/:id` | 200 |  |
| 2605 | GET | `/tactical-strategy-decision-management/player-roles` | 200 |  |
| 2606 | POST | `/tactical-strategy-decision-management/player-roles` | 404 | {"error":"Game plan not found","code":"TACT_GAME_PLAN_NOT_FOUND","details":{"gamePlanId":"22222222-2222-4222-8222-222222222201"},"requestId":"172dd018-7fd4-45ec-a630-f4bf1d793183"} |
| 2607 | GET | `/tactical-strategy-decision-management/player-roles/:id` | 404 | {"error":"Player role not found","code":"TACT_PLAYER_ROLE_NOT_FOUND","details":{"roleId":"72b7f4f4-c074-4769-bd02-415e95358b27"},"requestId":"6fa67bae-3801-4820-88e4-e267cef026af"} |
| 2608 | PATCH | `/tactical-strategy-decision-management/player-roles/:id` | 404 | {"error":"Player role not found","code":"TACT_PLAYER_ROLE_NOT_FOUND","details":{"roleId":"72b7f4f4-c074-4769-bd02-415e95358b27"},"requestId":"56933ef0-89d1-4753-8af5-ee2300b4566f"} |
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
| 2746 | GET | `/travel-accommodation-relocation/relocation-tasks/:id` | 404 | {"error":"RelocationTasks not found","code":"ACCOM_RELOCATION_TASKS_NOT_FOUND","details":{"relocation_tasksId":"3b93dc76-58d1-43f8-b0a9-21a00a53d207"},"requestId":"1966afe8-916f-459d-8e86-2f16152bbb0a"} |
| 2747 | PATCH | `/travel-accommodation-relocation/relocation-tasks/:id` | 404 | {"error":"RelocationTasks not found","code":"ACCOM_RELOCATION_TASKS_NOT_FOUND","details":{"relocation_tasksId":"3b93dc76-58d1-43f8-b0a9-21a00a53d207"},"requestId":"d38cc84a-985f-4623-9a1d-8707b0e0610f"} |
| 2751 | GET | `/travel-accommodation-relocation/reservations` | 200 |  |
| 2752 | POST | `/travel-accommodation-relocation/reservations` | 201 |  |
| 2753 | GET | `/travel-accommodation-relocation/reservations/:id` | 200 |  |
| 2754 | PATCH | `/travel-accommodation-relocation/reservations/:id` | 200 |  |
| 2755 | POST | `/travel-accommodation-relocation/reservations/:id/approve` | 200 |  |
| 2756 | POST | `/travel-accommodation-relocation/reservations/:id/reject` | 422 | {"error":"Invalid reservations status transition","code":"ACCOM_RESERVATIONS_INVALID_TRANSITION","details":{"from":"cancelled","to":"cancelled"},"requestId":"c2e7c325-0634-4fbe-8119-0615c0570b22"} |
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
| 2821 | GET | `/travel-logistics-management/travel-safety-plans/:id` | 404 | {"error":"TravelSafetyPlans not found","code":"LOGI_TRAVEL_SAFETY_PLANS_NOT_FOUND","details":{"travel_safety_plansId":"3324bbc2-99c5-4445-87de-28a6e37c05e3"},"requestId":"ffa6503d-736a-4fc1-9ed8-db6a438bcee3"} |
| 2822 | PATCH | `/travel-logistics-management/travel-safety-plans/:id` | 404 | {"error":"TravelSafetyPlans not found","code":"LOGI_TRAVEL_SAFETY_PLANS_NOT_FOUND","details":{"travel_safety_plansId":"3324bbc2-99c5-4445-87de-28a6e37c05e3"},"requestId":"93450bb8-f474-49be-8de7-72f11245d3ac"} |
| 2823 | POST | `/travel-logistics-management/travel-safety-plans/:id/approve` | 404 | {"error":"TravelSafetyPlans not found","code":"LOGI_TRAVEL_SAFETY_PLANS_NOT_FOUND","details":{"travel_safety_plansId":"3324bbc2-99c5-4445-87de-28a6e37c05e3"},"requestId":"8c74dae7-e2bd-4d30-935b-68703d86d239"} |
| 2824 | POST | `/travel-logistics-management/travel-safety-plans/:id/reject` | 404 | {"error":"TravelSafetyPlans not found","code":"LOGI_TRAVEL_SAFETY_PLANS_NOT_FOUND","details":{"travel_safety_plansId":"3324bbc2-99c5-4445-87de-28a6e37c05e3"},"requestId":"4cb05507-8961-4c4e-93e1-0dc7d478e22b"} |
| 2828 | GET | `/travel-logistics-management/traveller-manifest` | 200 |  |
| 2829 | POST | `/travel-logistics-management/traveller-manifest` | 201 |  |
| 2830 | GET | `/travel-logistics-management/traveller-manifest/:id` | 404 | {"error":"TravellerManifest not found","code":"LOGI_TRAVELLER_MANIFEST_NOT_FOUND","details":{"traveller_manifestId":"3324bbc2-99c5-4445-87de-28a6e37c05e3"},"requestId":"91d8ee61-b3a9-49bd-9ef3-3355bf8cd9ec"} |
| 2831 | PATCH | `/travel-logistics-management/traveller-manifest/:id` | 404 | {"error":"TravellerManifest not found","code":"LOGI_TRAVELLER_MANIFEST_NOT_FOUND","details":{"traveller_manifestId":"3324bbc2-99c5-4445-87de-28a6e37c05e3"},"requestId":"95b38e35-4f1e-4499-bb1c-2c163ae2d3b1"} |
| 2835 | GET | `/travel-logistics-management/trips` | 200 |  |
| 2836 | POST | `/travel-logistics-management/trips` | 201 |  |
| 2837 | GET | `/travel-logistics-management/trips/:id` | 200 |  |
| 2838 | PATCH | `/travel-logistics-management/trips/:id` | 200 |  |
