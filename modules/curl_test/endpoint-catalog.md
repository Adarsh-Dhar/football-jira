# MATCHDAY OS - full endpoint catalog (generated from the code)

All URLs: `http://localhost:4000/modules/<module><path>`. Every call needs the 3 headers below; POSTs also need `Idempotency-Key` where marked `idem`.

```bash
export B=http://localhost:4000/modules
export H=(-H 'Authorization: Bearer dev-token' -H 'x-club-id: 11111111-1111-4111-8111-111111111111' -H 'Content-Type: application/json')
# usage: curl -s "${H[@]}" $B/<module>/<path>
```

Bodies are auto-generated from each Zod schema (required fields only). They are structurally valid; free-text enums (e.g. `cardType`) need a real value - see demo.sh for verified ones. `:id` = uuid returned by the matching create call.

## Index

| Module | Endpoints |
|---|---|
| [academy-youth-development](#academy-youth-development) | 195 |
| [ai-football-operations-intelligence](#ai-football-operations-intelligence) | 18 |
| [ai-manager-automation](#ai-manager-automation) | 15 |
| [change-impact-engine](#change-impact-engine) | 30 |
| [club-command-centre](#club-command-centre) | 24 |
| [club-ethics-conduct-compliance](#club-ethics-conduct-compliance) | 52 |
| [club-events-hospitality-community-engagement](#club-events-hospitality-community-engagement) | 34 |
| [club-knowledge-standard-operating-procedures](#club-knowledge-standard-operating-procedures) | 28 |
| [club-structure-hierarchy-governance](#club-structure-hierarchy-governance) | 44 |
| [coaching-training-management](#coaching-training-management) | 34 |
| [communication-internal-collaboration](#communication-internal-collaboration) | 33 |
| [contracts-transfers-registration](#contracts-transfers-registration) | 39 |
| [cross-department-dependency-engine](#cross-department-dependency-engine) | 17 |
| [department-management](#department-management) | 20 |
| [facilities-infrastructure-maintenance](#facilities-infrastructure-maintenance) | 42 |
| [finance-budgets-club-expenditure](#finance-budgets-club-expenditure) | 44 |
| [fixture-matchweek-manager](#fixture-matchweek-manager) | 30 |
| [injury-management-rehabilitation](#injury-management-rehabilitation) | 50 |
| [kit-equipment-management](#kit-equipment-management) | 34 |
| [match-officials-competition-administration](#match-officials-competition-administration) | 42 |
| [matchday-operations-incident-centre](#matchday-operations-incident-centre) | 20 |
| [media-communications-management](#media-communications-management) | 19 |
| [media-marketing-club-communications](#media-marketing-club-communications) | 38 |
| [medical-performance-coordination](#medical-performance-coordination) | 42 |
| [nutrition-catering-management](#nutrition-catering-management) | 36 |
| [player-discipline-fines-behaviour-management](#player-discipline-fines-behaviour-management) | 44 |
| [player-performance-sports-science](#player-performance-sports-science) | 40 |
| [player-pr-personal-branding-reputation](#player-pr-personal-branding-reputation) | 54 |
| [player-relations-management](#player-relations-management) | 52 |
| [player-welfare-personal-support](#player-welfare-personal-support) | 48 |
| [recruitment-scouting-talent-identification](#recruitment-scouting-talent-identification) | 44 |
| [season-planning-long-term-strategy](#season-planning-long-term-strategy) | 32 |
| [security-safety-risk-management](#security-safety-risk-management) | 32 |
| [squad-player-coordination](#squad-player-coordination) | 34 |
| [staff-management-human-resources](#staff-management-human-resources) | 56 |
| [suspension-player-eligibility-management](#suspension-player-eligibility-management) | 40 |
| [tactical-strategy-decision-management](#tactical-strategy-decision-management) | 42 |
| [team-culture-social-activities-team-bonding](#team-culture-social-activities-team-bonding) | 48 |
| [travel-accommodation-relocation](#travel-accommodation-relocation) | 34 |
| [travel-logistics-management](#travel-logistics-management) | 38 |
| **Total** | **1618** |

## academy-youth-development

### `/assessments`
```bash
curl -s "${H[@]}" $B/academy-youth-development/assessments/compare
curl -s "${H[@]}" $B/academy-youth-development/assessments/templates
curl -s "${H[@]}" -X POST $B/academy-youth-development/assessments/templates -d '{"name": "demo name", "category": "technical"}'
curl -s "${H[@]}" $B/academy-youth-development/assessments/players/:playerId/history
curl -s "${H[@]}" -X POST $B/academy-youth-development/assessments/players/:playerId/:category -d '{"playerId": "demo playerId", "category": "technical"}'
curl -s "${H[@]}" $B/academy-youth-development/assessments
curl -s "${H[@]}" -X POST $B/academy-youth-development/assessments -d '{"playerId": "demo playerId", "category": "technical"}'
curl -s "${H[@]}" $B/academy-youth-development/assessments/:assessmentId
curl -s "${H[@]}" -X PATCH $B/academy-youth-development/assessments/:assessmentId -d '{}'
```
### `/attendance`
```bash
curl -s "${H[@]}" $B/academy-youth-development/attendance/report
curl -s "${H[@]}" $B/academy-youth-development/attendance/players/:playerId/history
curl -s "${H[@]}" $B/academy-youth-development/attendance/teams/:teamId/summary
curl -s "${H[@]}" $B/academy-youth-development/attendance
curl -s "${H[@]}" -X POST $B/academy-youth-development/attendance -d '{"records": [{"playerId": "demo playerId", "status": "present"}]}'
curl -s "${H[@]}" -X PATCH $B/academy-youth-development/attendance/:attendanceId -d '{"status": "present"}'
```
### `/coaches`
```bash
curl -s "${H[@]}" $B/academy-youth-development/coaches
curl -s "${H[@]}" -X POST $B/academy-youth-development/coaches -d '{"firstName": "demo firstName", "lastName": "demo lastName"}'
curl -s "${H[@]}" $B/academy-youth-development/coaches/:coachId
curl -s "${H[@]}" -X PATCH $B/academy-youth-development/coaches/:coachId -d '{}'
curl -s "${H[@]}" $B/academy-youth-development/coaches/:coachId/teams
curl -s "${H[@]}" -X POST $B/academy-youth-development/coaches/:coachId/qualifications -d '{"qualificationType": "demo qualificationType"}'
curl -s "${H[@]}" -X PATCH $B/academy-youth-development/coaches/:coachId/qualifications/:qualificationId -d '{}'
```
### `/contracts`
```bash
curl -s "${H[@]}" -X POST $B/academy-youth-development/contracts/webhooks/docusign
curl -s "${H[@]}" $B/academy-youth-development/contracts
curl -s "${H[@]}" -X POST $B/academy-youth-development/contracts -d '{"type": "player_contract", "title": "demo title"}'
curl -s "${H[@]}" $B/academy-youth-development/contracts/:agreementId
curl -s "${H[@]}" -X PATCH $B/academy-youth-development/contracts/:agreementId -d '{}'
curl -s "${H[@]}" -X POST $B/academy-youth-development/contracts/:agreementId/submit
curl -s "${H[@]}" -X POST $B/academy-youth-development/contracts/:agreementId/approve -d '{"decision": "approved"}'
curl -s "${H[@]}" -X POST $B/academy-youth-development/contracts/:agreementId/reject -d '{"decision": "approved"}'
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/academy-youth-development/contracts/:agreementId/send-for-signature -d '{"signerName": "demo signerName", "signerEmail": "demo@example.com"}'
curl -s "${H[@]}" $B/academy-youth-development/contracts/:agreementId/signature-status
curl -s "${H[@]}" -X POST $B/academy-youth-development/contracts/:agreementId/renewals
curl -s "${H[@]}" -X POST $B/academy-youth-development/contracts/:agreementId/terminate -d '{"reason": "demo reason"}'
```
### `/development-plans`
```bash
curl -s "${H[@]}" $B/academy-youth-development/development-plans
curl -s "${H[@]}" -X POST $B/academy-youth-development/development-plans -d '{"playerId": "demo playerId", "title": "demo title"}'
curl -s "${H[@]}" $B/academy-youth-development/development-plans/:planId
curl -s "${H[@]}" -X PATCH $B/academy-youth-development/development-plans/:planId -d '{}'
curl -s "${H[@]}" -X POST $B/academy-youth-development/development-plans/:planId/goals -d '{"title": "demo title"}'
curl -s "${H[@]}" -X PATCH $B/academy-youth-development/development-plans/:planId/goals/:goalId -d '{}'
curl -s "${H[@]}" -X POST $B/academy-youth-development/development-plans/:planId/goals/:goalId/complete -d '{}'
curl -s "${H[@]}" -X POST $B/academy-youth-development/development-plans/:planId/reviews -d '{"scheduledAt": "2026-12-12T15:00:00Z"}'
curl -s "${H[@]}" -X POST $B/academy-youth-development/development-plans/:planId/feedback -d '{"note": "demo note"}'
curl -s "${H[@]}" $B/academy-youth-development/development-plans/:planId/history
```
### `/documents`
```bash
curl -s "${H[@]}" -X POST $B/academy-youth-development/documents/upload
curl -s "${H[@]}" $B/academy-youth-development/documents/players/:playerId
curl -s "${H[@]}" $B/academy-youth-development/documents
curl -s "${H[@]}" -X POST $B/academy-youth-development/documents -d '{"documentType": "demo documentType", "title": "demo title"}'
curl -s "${H[@]}" $B/academy-youth-development/documents/:documentId
curl -s "${H[@]}" -X POST $B/academy-youth-development/documents/:documentId/download-url
curl -s "${H[@]}" -X PUT $B/academy-youth-development/documents/:documentId
curl -s "${H[@]}" -X POST $B/academy-youth-development/documents/:documentId/verify -d '{"decision": "verified"}'
curl -s "${H[@]}" -X POST $B/academy-youth-development/documents/:documentId/reject -d '{"decision": "verified"}'
curl -s "${H[@]}" -X PATCH $B/academy-youth-development/documents/:documentId/expiry -d '{"expiryDate": "2026-12-12"}'
curl -s "${H[@]}" $B/academy-youth-development/documents/:documentId/verification-history
```
### `/education`
```bash
curl -s "${H[@]}" $B/academy-youth-development/education
curl -s "${H[@]}" -X POST $B/academy-youth-development/education -d '{"playerId": "demo playerId", "institutionName": "demo institutionName"}'
curl -s "${H[@]}" $B/academy-youth-development/education/players/:playerId
curl -s "${H[@]}" $B/academy-youth-development/education/:commitmentId
curl -s "${H[@]}" -X PATCH $B/academy-youth-development/education/:commitmentId -d '{}'
curl -s "${H[@]}" -X POST $B/academy-youth-development/education/:commitmentId/status -d '{"status": "active"}'
```
### `/events`
```bash
curl -s "${H[@]}" $B/academy-youth-development/events/camps
curl -s "${H[@]}" -X POST $B/academy-youth-development/events/camps -d '{"title": "demo title", "type": "camp", "startsAt": "2026-12-12T15:00:00Z"}'
curl -s "${H[@]}" $B/academy-youth-development/events/tournaments
curl -s "${H[@]}" -X POST $B/academy-youth-development/events/tournaments -d '{"title": "demo title", "type": "camp", "startsAt": "2026-12-12T15:00:00Z"}'
curl -s "${H[@]}" $B/academy-youth-development/events/parent-meetings
curl -s "${H[@]}" -X POST $B/academy-youth-development/events/parent-meetings -d '{"title": "demo title", "type": "camp", "startsAt": "2026-12-12T15:00:00Z"}'
curl -s "${H[@]}" $B/academy-youth-development/events/development-events
curl -s "${H[@]}" -X POST $B/academy-youth-development/events/development-events -d '{"title": "demo title", "type": "camp", "startsAt": "2026-12-12T15:00:00Z"}'
curl -s "${H[@]}" $B/academy-youth-development/events
curl -s "${H[@]}" -X POST $B/academy-youth-development/events -d '{"title": "demo title", "type": "camp", "startsAt": "2026-12-12T15:00:00Z"}'
curl -s "${H[@]}" $B/academy-youth-development/events/:eventId
curl -s "${H[@]}" -X PATCH $B/academy-youth-development/events/:eventId -d '{}'
curl -s "${H[@]}" -X POST $B/academy-youth-development/events/:eventId/cancel -d '{}'
curl -s "${H[@]}" -X POST $B/academy-youth-development/events/:eventId/participants -d '{}'
curl -s "${H[@]}" -X DELETE $B/academy-youth-development/events/:eventId/participants/:participantId
```
### `/fixtures`
```bash
curl -s "${H[@]}" $B/academy-youth-development/fixtures
curl -s "${H[@]}" -X POST $B/academy-youth-development/fixtures -d '{"scheduledAt": "2026-12-12T15:00:00Z"}'
curl -s "${H[@]}" $B/academy-youth-development/fixtures/teams/:teamId
curl -s "${H[@]}" $B/academy-youth-development/fixtures/:fixtureId
curl -s "${H[@]}" -X PATCH $B/academy-youth-development/fixtures/:fixtureId -d '{}'
curl -s "${H[@]}" -X POST $B/academy-youth-development/fixtures/:fixtureId/postpone -d '{}'
curl -s "${H[@]}" -X POST $B/academy-youth-development/fixtures/:fixtureId/reschedule -d '{}'
curl -s "${H[@]}" -X POST $B/academy-youth-development/fixtures/:fixtureId/cancel -d '{}'
curl -s "${H[@]}" -X POST $B/academy-youth-development/fixtures/:fixtureId/result -d '{"homeScore": 1, "awayScore": 1}'
```
### `/guardian-consents`
```bash
curl -s "${H[@]}" -X POST $B/academy-youth-development/guardian-consents -d '{"playerId": "demo playerId", "guardianId": "demo guardianId", "consentType": "photography", "purpose": "demo purpose"}'
curl -s "${H[@]}" $B/academy-youth-development/guardian-consents/players/:playerId
curl -s "${H[@]}" $B/academy-youth-development/guardian-consents/check
curl -s "${H[@]}" $B/academy-youth-development/guardian-consents/:consentId
curl -s "${H[@]}" -X PATCH $B/academy-youth-development/guardian-consents/:consentId -d '{}'
curl -s "${H[@]}" -X POST $B/academy-youth-development/guardian-consents/:consentId/approve -d '{"decision": "granted"}'
curl -s "${H[@]}" -X POST $B/academy-youth-development/guardian-consents/:consentId/withdraw -d '{"decision": "granted"}'
curl -s "${H[@]}" $B/academy-youth-development/guardian-consents/:consentId/history
```
### `/guardians`
```bash
curl -s "${H[@]}" $B/academy-youth-development/guardians
curl -s "${H[@]}" -X POST $B/academy-youth-development/guardians -d '{"firstName": "demo firstName", "lastName": "demo lastName"}'
curl -s "${H[@]}" $B/academy-youth-development/guardians/:guardianId
curl -s "${H[@]}" -X PATCH $B/academy-youth-development/guardians/:guardianId -d '{}'
curl -s "${H[@]}" -X POST $B/academy-youth-development/guardians/:guardianId/players -d '{"playerId": "demo playerId", "relationship": "parent"}'
curl -s "${H[@]}" -X DELETE $B/academy-youth-development/guardians/:guardianId/players/:playerId
curl -s "${H[@]}" $B/academy-youth-development/guardians/:guardianId/players
curl -s "${H[@]}" -X PATCH $B/academy-youth-development/guardians/:guardianId/contact-preferences -d '{"contactPermissions": ["demo contactPermissions"]}'
curl -s "${H[@]}" -X POST $B/academy-youth-development/guardians/:guardianId/devices -d '{"token": "demo token", "platform": "ios"}'
```
### `/pathways`
```bash
curl -s "${H[@]}" $B/academy-youth-development/pathways/players/:playerId/progression
curl -s "${H[@]}" $B/academy-youth-development/pathways/players/:playerId/transitions
curl -s "${H[@]}" -X POST $B/academy-youth-development/pathways/transitions -d '{"playerId": "demo playerId", "toStageId": "demo toStageId"}'
curl -s "${H[@]}" -X POST $B/academy-youth-development/pathways/transitions/:transitionId/approve -d '{"decision": "approved"}'
curl -s "${H[@]}" -X POST $B/academy-youth-development/pathways/transitions/:transitionId/reject -d '{"decision": "approved"}'
curl -s "${H[@]}" $B/academy-youth-development/pathways
curl -s "${H[@]}" -X POST $B/academy-youth-development/pathways -d '{"name": "demo name"}'
curl -s "${H[@]}" $B/academy-youth-development/pathways/:pathwayId
curl -s "${H[@]}" -X PATCH $B/academy-youth-development/pathways/:pathwayId -d '{}'
curl -s "${H[@]}" -X POST $B/academy-youth-development/pathways/:pathwayId/stages -d '{"name": "demo name", "order": 1}'
curl -s "${H[@]}" -X PATCH $B/academy-youth-development/pathways/:pathwayId/stages/:stageId -d '{}'
```
### `/placements`
```bash
curl -s "${H[@]}" $B/academy-youth-development/placements
curl -s "${H[@]}" -X POST $B/academy-youth-development/placements -d '{"playerId": "demo playerId", "placementType": "loan", "hostOrganization": "demo hostOrganization", "startDate": "2026-12-12"}'
curl -s "${H[@]}" $B/academy-youth-development/placements/players/:playerId
curl -s "${H[@]}" $B/academy-youth-development/placements/:placementId
curl -s "${H[@]}" -X PATCH $B/academy-youth-development/placements/:placementId -d '{}'
curl -s "${H[@]}" -X POST $B/academy-youth-development/placements/:placementId/approve
curl -s "${H[@]}" -X POST $B/academy-youth-development/placements/:placementId/reject
curl -s "${H[@]}" -X POST $B/academy-youth-development/placements/:placementId/activate
curl -s "${H[@]}" -X POST $B/academy-youth-development/placements/:placementId/complete -d '{}'
curl -s "${H[@]}" -X POST $B/academy-youth-development/placements/:placementId/terminate -d '{}'
```
### `/players`
```bash
curl -s "${H[@]}" $B/academy-youth-development/players
curl -s "${H[@]}" -X POST $B/academy-youth-development/players -d '{"firstName": "demo firstName", "lastName": "demo lastName", "dateOfBirth": "2026-12-12"}'
curl -s "${H[@]}" $B/academy-youth-development/players/:playerId
curl -s "${H[@]}" -X PATCH $B/academy-youth-development/players/:playerId -d '{}'
curl -s "${H[@]}" -X PATCH $B/academy-youth-development/players/:playerId/status -d '{"status": "active"}'
curl -s "${H[@]}" $B/academy-youth-development/players/:playerId/teams
curl -s "${H[@]}" $B/academy-youth-development/players/:playerId/history
curl -s "${H[@]}" $B/academy-youth-development/players/:playerId/development
```
### `/registrations`
```bash
curl -s "${H[@]}" $B/academy-youth-development/registrations/eligibility
curl -s "${H[@]}" $B/academy-youth-development/registrations
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/academy-youth-development/registrations -d '{"playerId": "demo playerId"}'
curl -s "${H[@]}" $B/academy-youth-development/registrations/:registrationId
curl -s "${H[@]}" -X PATCH $B/academy-youth-development/registrations/:registrationId -d '{}'
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/academy-youth-development/registrations/:registrationId/submit
curl -s "${H[@]}" -X POST $B/academy-youth-development/registrations/:registrationId/approve
curl -s "${H[@]}" -X POST $B/academy-youth-development/registrations/:registrationId/reject -d '{"reason": "demo reason"}'
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/academy-youth-development/registrations/:registrationId/renew
curl -s "${H[@]}" $B/academy-youth-development/registrations/:registrationId/expiry
curl -s "${H[@]}" -X POST $B/academy-youth-development/registrations/:registrationId/reconcile
```
### `/reports`
```bash
curl -s "${H[@]}" $B/academy-youth-development/reports/overview
curl -s "${H[@]}" $B/academy-youth-development/reports/players
curl -s "${H[@]}" $B/academy-youth-development/reports/teams
curl -s "${H[@]}" $B/academy-youth-development/reports/attendance
curl -s "${H[@]}" $B/academy-youth-development/reports/development
curl -s "${H[@]}" $B/academy-youth-development/reports/assessments
curl -s "${H[@]}" $B/academy-youth-development/reports/trials
curl -s "${H[@]}" $B/academy-youth-development/reports/registrations
curl -s "${H[@]}" $B/academy-youth-development/reports/coaches
curl -s "${H[@]}" $B/academy-youth-development/reports/progression
```
### `/safeguarding`
```bash
curl -s "${H[@]}" $B/academy-youth-development/safeguarding/cases
curl -s "${H[@]}" -X POST $B/academy-youth-development/safeguarding/reports -d '{"category": "abuse", "description": "demo description"}'
curl -s "${H[@]}" $B/academy-youth-development/safeguarding/cases/:caseId
curl -s "${H[@]}" -X POST $B/academy-youth-development/safeguarding/cases/:caseId/assign -d '{"officerId": "demo officerId"}'
curl -s "${H[@]}" -X PATCH $B/academy-youth-development/safeguarding/cases/:caseId -d '{}'
curl -s "${H[@]}" -X POST $B/academy-youth-development/safeguarding/cases/:caseId/actions -d '{"action": "demo action"}'
curl -s "${H[@]}" -X POST $B/academy-youth-development/safeguarding/cases/:caseId/reviews -d '{"outcome": "demo outcome"}'
curl -s "${H[@]}" $B/academy-youth-development/safeguarding/cases/:caseId/audit
```
### `/scholarships`
```bash
curl -s "${H[@]}" $B/academy-youth-development/scholarships
curl -s "${H[@]}" -X POST $B/academy-youth-development/scholarships -d '{"playerId": "demo playerId", "name": "demo name"}'
curl -s "${H[@]}" $B/academy-youth-development/scholarships/players/:playerId
curl -s "${H[@]}" $B/academy-youth-development/scholarships/:scholarshipId
curl -s "${H[@]}" -X PATCH $B/academy-youth-development/scholarships/:scholarshipId -d '{}'
curl -s "${H[@]}" -X POST $B/academy-youth-development/scholarships/:scholarshipId/decision -d '{"decision": "awarded"}'
curl -s "${H[@]}" -X POST $B/academy-youth-development/scholarships/:scholarshipId/renew
```
### `/teams`
```bash
curl -s "${H[@]}" $B/academy-youth-development/teams
curl -s "${H[@]}" -X POST $B/academy-youth-development/teams -d '{"name": "demo name", "ageGroup": "demo ageGroup"}'
curl -s "${H[@]}" $B/academy-youth-development/teams/:teamId
curl -s "${H[@]}" -X PATCH $B/academy-youth-development/teams/:teamId -d '{}'
curl -s "${H[@]}" -X POST $B/academy-youth-development/teams/:teamId/players -d '{"playerId": "demo playerId"}'
curl -s "${H[@]}" -X DELETE $B/academy-youth-development/teams/:teamId/players/:playerId
curl -s "${H[@]}" -X POST $B/academy-youth-development/teams/:teamId/coaches -d '{"coachId": "demo coachId"}'
curl -s "${H[@]}" -X DELETE $B/academy-youth-development/teams/:teamId/coaches/:coachId
curl -s "${H[@]}" $B/academy-youth-development/teams/:teamId/roster
curl -s "${H[@]}" $B/academy-youth-development/teams/:teamId/history
```
### `/training-sessions`
```bash
curl -s "${H[@]}" $B/academy-youth-development/training-sessions
curl -s "${H[@]}" -X POST $B/academy-youth-development/training-sessions -d '{"teamId": "demo teamId", "title": "demo title", "scheduledAt": "2026-12-12T15:00:00Z"}'
curl -s "${H[@]}" $B/academy-youth-development/training-sessions/:sessionId
curl -s "${H[@]}" -X PATCH $B/academy-youth-development/training-sessions/:sessionId -d '{}'
curl -s "${H[@]}" -X POST $B/academy-youth-development/training-sessions/:sessionId/cancel -d '{}'
curl -s "${H[@]}" -X PUT $B/academy-youth-development/training-sessions/:sessionId/coaches -d '{"coachIds": ["demo coachIds"]}'
curl -s "${H[@]}" $B/academy-youth-development/training-sessions/:sessionId/participants
curl -s "${H[@]}" -X POST $B/academy-youth-development/training-sessions/:sessionId/complete
```
### `/trials`
```bash
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/academy-youth-development/trials/applications -d '{"firstName": "demo firstName", "lastName": "demo lastName", "dateOfBirth": "2026-12-12", "guardianName": "demo guardianName", "guardianEmail": "demo@example.com"}'
curl -s "${H[@]}" $B/academy-youth-development/trials
curl -s "${H[@]}" $B/academy-youth-development/trials/:trialId
curl -s "${H[@]}" -X POST $B/academy-youth-development/trials/:trialId/schedule -d '{"scheduledAt": "2026-12-12T15:00:00Z"}'
curl -s "${H[@]}" -X POST $B/academy-youth-development/trials/:trialId/feedback/scout -d '{}'
curl -s "${H[@]}" -X POST $B/academy-youth-development/trials/:trialId/feedback/coach -d '{}'
curl -s "${H[@]}" -X POST $B/academy-youth-development/trials/:trialId/decision -d '{"decision": "approved"}'
curl -s "${H[@]}" -X POST $B/academy-youth-development/trials/:trialId/approve
curl -s "${H[@]}" -X POST $B/academy-youth-development/trials/:trialId/reject -d '{"decision": "approved"}'
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/academy-youth-development/trials/:trialId/convert
```

## ai-football-operations-intelligence

### `/agents`
```bash
curl -s "${H[@]}" $B/ai-football-operations-intelligence/agents
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/ai-football-operations-intelligence/agents -d '{"title": "demo title"}'
curl -s "${H[@]}" $B/ai-football-operations-intelligence/agents/:id
curl -s "${H[@]}" -X PATCH $B/ai-football-operations-intelligence/agents/:id -d '{}'
```
### `/briefings`
```bash
curl -s "${H[@]}" $B/ai-football-operations-intelligence/briefings
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/ai-football-operations-intelligence/briefings -d '{"title": "demo title"}'
curl -s "${H[@]}" $B/ai-football-operations-intelligence/briefings/:id
curl -s "${H[@]}" -X PATCH $B/ai-football-operations-intelligence/briefings/:id -d '{}'
```
### `/queries`
```bash
curl -s "${H[@]}" $B/ai-football-operations-intelligence/queries
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/ai-football-operations-intelligence/queries -d '{"title": "demo title"}'
curl -s "${H[@]}" $B/ai-football-operations-intelligence/queries/:id
curl -s "${H[@]}" -X PATCH $B/ai-football-operations-intelligence/queries/:id -d '{}'
```
### `/suggestions`
```bash
curl -s "${H[@]}" $B/ai-football-operations-intelligence/suggestions
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/ai-football-operations-intelligence/suggestions -d '{"title": "demo title"}'
curl -s "${H[@]}" $B/ai-football-operations-intelligence/suggestions/:id
curl -s "${H[@]}" -X PATCH $B/ai-football-operations-intelligence/suggestions/:id -d '{}'
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/ai-football-operations-intelligence/suggestions/:id/accept
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/ai-football-operations-intelligence/suggestions/:id/reject
```

## ai-manager-automation

### `/automation-rules`
```bash
curl -s "${H[@]}" $B/ai-manager-automation/automation-rules
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/ai-manager-automation/automation-rules -d '{"title": "demo title"}'
curl -s "${H[@]}" $B/ai-manager-automation/automation-rules/:id
curl -s "${H[@]}" -X PATCH $B/ai-manager-automation/automation-rules/:id -d '{}'
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/ai-manager-automation/automation-rules/:id/approve
```
### `/proposed-actions`
```bash
curl -s "${H[@]}" $B/ai-manager-automation/proposed-actions
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/ai-manager-automation/proposed-actions -d '{"title": "demo title"}'
curl -s "${H[@]}" $B/ai-manager-automation/proposed-actions/:id
curl -s "${H[@]}" -X PATCH $B/ai-manager-automation/proposed-actions/:id -d '{}'
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/ai-manager-automation/proposed-actions/:id/approve
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/ai-manager-automation/proposed-actions/:id/reject
```
### `/workflow-runs`
```bash
curl -s "${H[@]}" $B/ai-manager-automation/workflow-runs
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/ai-manager-automation/workflow-runs -d '{"title": "demo title"}'
curl -s "${H[@]}" $B/ai-manager-automation/workflow-runs/:id
curl -s "${H[@]}" -X PATCH $B/ai-manager-automation/workflow-runs/:id -d '{}'
```

## change-impact-engine

### `/action-plans`
```bash
curl -s "${H[@]}" $B/change-impact-engine/action-plans
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/change-impact-engine/action-plans -d '{"assessmentId": "22222222-2222-4222-8222-222222222201", "title": "demo title"}'
curl -s "${H[@]}" $B/change-impact-engine/action-plans/:id
curl -s "${H[@]}" -X PATCH $B/change-impact-engine/action-plans/:id -d '{}'
```
### `/affected-modules`
```bash
curl -s "${H[@]}" $B/change-impact-engine/affected-modules
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/change-impact-engine/affected-modules -d '{"assessmentId": "22222222-2222-4222-8222-222222222201", "moduleKey": "demo moduleKey"}'
curl -s "${H[@]}" $B/change-impact-engine/affected-modules/:id
curl -s "${H[@]}" -X PATCH $B/change-impact-engine/affected-modules/:id -d '{}'
```
### `/change-events`
```bash
curl -s "${H[@]}" $B/change-impact-engine/change-events
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/change-impact-engine/change-events -d '{"title": "demo title", "sourceModule": "demo sourceModule", "changeType": "demo changeType"}'
curl -s "${H[@]}" $B/change-impact-engine/change-events/:id
curl -s "${H[@]}" -X PATCH $B/change-impact-engine/change-events/:id -d '{}'
```
### `/impact-assessments`
```bash
curl -s "${H[@]}" $B/change-impact-engine/impact-assessments
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/change-impact-engine/impact-assessments -d '{"changeEventId": "22222222-2222-4222-8222-222222222201"}'
curl -s "${H[@]}" $B/change-impact-engine/impact-assessments/:id
curl -s "${H[@]}" -X PATCH $B/change-impact-engine/impact-assessments/:id -d '{}'
```
### `/rules`
```bash
curl -s "${H[@]}" $B/change-impact-engine/rules
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/change-impact-engine/rules -d '{"name": "demo name", "triggerEvent": "demo triggerEvent"}'
curl -s "${H[@]}" $B/change-impact-engine/rules/:id
curl -s "${H[@]}" -X PATCH $B/change-impact-engine/rules/:id -d '{}'
curl -s "${H[@]}" -X POST $B/change-impact-engine/rules/:id/approve
curl -s "${H[@]}" -X POST $B/change-impact-engine/rules/:id/reject
```
### `/workflow-runs`
```bash
curl -s "${H[@]}" $B/change-impact-engine/workflow-runs
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/change-impact-engine/workflow-runs -d '{"templateId": "22222222-2222-4222-8222-222222222201"}'
curl -s "${H[@]}" $B/change-impact-engine/workflow-runs/:id
curl -s "${H[@]}" -X PATCH $B/change-impact-engine/workflow-runs/:id -d '{}'
```
### `/workflow-templates`
```bash
curl -s "${H[@]}" $B/change-impact-engine/workflow-templates
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/change-impact-engine/workflow-templates -d '{"name": "demo name"}'
curl -s "${H[@]}" $B/change-impact-engine/workflow-templates/:id
curl -s "${H[@]}" -X PATCH $B/change-impact-engine/workflow-templates/:id -d '{}'
```

## club-command-centre

### `/briefings`
```bash
curl -s "${H[@]}" $B/club-command-centre/briefings
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/club-command-centre/briefings -d '{"title": "demo title", "briefingDate": "2026-12-12"}'
curl -s "${H[@]}" $B/club-command-centre/briefings/:id
curl -s "${H[@]}" -X PATCH $B/club-command-centre/briefings/:id -d '{}'
```
### `/calendar-events`
```bash
curl -s "${H[@]}" $B/club-command-centre/calendar-events
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/club-command-centre/calendar-events -d '{"title": "demo title", "startsAt": "2026-12-12T15:00:00Z"}'
curl -s "${H[@]}" $B/club-command-centre/calendar-events/:id
curl -s "${H[@]}" -X PATCH $B/club-command-centre/calendar-events/:id -d '{}'
```
### `/kpis`
```bash
curl -s "${H[@]}" $B/club-command-centre/kpis
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/club-command-centre/kpis -d '{"name": "demo name", "metricKey": "demo metricKey"}'
curl -s "${H[@]}" $B/club-command-centre/kpis/:id
curl -s "${H[@]}" -X PATCH $B/club-command-centre/kpis/:id -d '{}'
```
### `/notifications`
```bash
curl -s "${H[@]}" $B/club-command-centre/notifications
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/club-command-centre/notifications -d '{"title": "demo title"}'
curl -s "${H[@]}" $B/club-command-centre/notifications/:id
curl -s "${H[@]}" -X PATCH $B/club-command-centre/notifications/:id -d '{}'
```
### `/reports`
```bash
curl -s "${H[@]}" $B/club-command-centre/reports
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/club-command-centre/reports -d '{"title": "demo title", "reportType": "demo reportType"}'
curl -s "${H[@]}" $B/club-command-centre/reports/:id
curl -s "${H[@]}" -X PATCH $B/club-command-centre/reports/:id -d '{}'
```
### `/widgets`
```bash
curl -s "${H[@]}" $B/club-command-centre/widgets
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/club-command-centre/widgets -d '{"title": "demo title", "widgetType": "demo widgetType"}'
curl -s "${H[@]}" $B/club-command-centre/widgets/:id
curl -s "${H[@]}" -X PATCH $B/club-command-centre/widgets/:id -d '{}'
```

## club-ethics-conduct-compliance

### `/acknowledgements`
```bash
curl -s "${H[@]}" $B/club-ethics-conduct-compliance/acknowledgements
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/club-ethics-conduct-compliance/acknowledgements -d '{"policyId": "22222222-2222-4222-8222-222222222201", "personId": "22222222-2222-4222-8222-222222222201"}'
curl -s "${H[@]}" $B/club-ethics-conduct-compliance/acknowledgements/:id
curl -s "${H[@]}" -X PATCH $B/club-ethics-conduct-compliance/acknowledgements/:id -d '{}'
```
### `/audit-actions`
```bash
curl -s "${H[@]}" $B/club-ethics-conduct-compliance/audit-actions
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/club-ethics-conduct-compliance/audit-actions -d '{"auditId": "22222222-2222-4222-8222-222222222201", "title": "demo title"}'
curl -s "${H[@]}" $B/club-ethics-conduct-compliance/audit-actions/:id
curl -s "${H[@]}" -X PATCH $B/club-ethics-conduct-compliance/audit-actions/:id -d '{}'
```
### `/audits`
```bash
curl -s "${H[@]}" $B/club-ethics-conduct-compliance/audits
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/club-ethics-conduct-compliance/audits -d '{"title": "demo title"}'
curl -s "${H[@]}" $B/club-ethics-conduct-compliance/audits/:id
curl -s "${H[@]}" -X PATCH $B/club-ethics-conduct-compliance/audits/:id -d '{}'
```
### `/declarations`
```bash
curl -s "${H[@]}" $B/club-ethics-conduct-compliance/declarations
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/club-ethics-conduct-compliance/declarations -d '{"declarantId": "22222222-2222-4222-8222-222222222201", "declarationType": "demo declarationType"}'
curl -s "${H[@]}" $B/club-ethics-conduct-compliance/declarations/:id
curl -s "${H[@]}" -X PATCH $B/club-ethics-conduct-compliance/declarations/:id -d '{}'
```
### `/gifts-hospitality`
```bash
curl -s "${H[@]}" $B/club-ethics-conduct-compliance/gifts-hospitality
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/club-ethics-conduct-compliance/gifts-hospitality -d '{"giver": "demo giver", "recipientId": "22222222-2222-4222-8222-222222222201"}'
curl -s "${H[@]}" $B/club-ethics-conduct-compliance/gifts-hospitality/:id
curl -s "${H[@]}" -X PATCH $B/club-ethics-conduct-compliance/gifts-hospitality/:id -d '{}'
curl -s "${H[@]}" -X POST $B/club-ethics-conduct-compliance/gifts-hospitality/:id/approve
curl -s "${H[@]}" -X POST $B/club-ethics-conduct-compliance/gifts-hospitality/:id/reject
```
### `/integrity-reports`
```bash
curl -s "${H[@]}" $B/club-ethics-conduct-compliance/integrity-reports
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/club-ethics-conduct-compliance/integrity-reports -d '{"title": "demo title", "integrityType": "demo integrityType"}'
curl -s "${H[@]}" $B/club-ethics-conduct-compliance/integrity-reports/:id
curl -s "${H[@]}" -X PATCH $B/club-ethics-conduct-compliance/integrity-reports/:id -d '{}'
```
### `/investigations`
```bash
curl -s "${H[@]}" $B/club-ethics-conduct-compliance/investigations
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/club-ethics-conduct-compliance/investigations -d '{"title": "demo title", "caseRef": "demo caseRef"}'
curl -s "${H[@]}" $B/club-ethics-conduct-compliance/investigations/:id
curl -s "${H[@]}" -X PATCH $B/club-ethics-conduct-compliance/investigations/:id -d '{}'
```
### `/policies`
```bash
curl -s "${H[@]}" $B/club-ethics-conduct-compliance/policies
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/club-ethics-conduct-compliance/policies -d '{"title": "demo title", "policyType": "demo policyType", "version": "demo version"}'
curl -s "${H[@]}" $B/club-ethics-conduct-compliance/policies/:id
curl -s "${H[@]}" -X PATCH $B/club-ethics-conduct-compliance/policies/:id -d '{}'
curl -s "${H[@]}" -X POST $B/club-ethics-conduct-compliance/policies/:id/approve
curl -s "${H[@]}" -X POST $B/club-ethics-conduct-compliance/policies/:id/reject
```
### `/safeguarding-cases`
```bash
curl -s "${H[@]}" $B/club-ethics-conduct-compliance/safeguarding-cases
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/club-ethics-conduct-compliance/safeguarding-cases -d '{"caseRef": "demo caseRef"}'
curl -s "${H[@]}" $B/club-ethics-conduct-compliance/safeguarding-cases/:id
curl -s "${H[@]}" -X PATCH $B/club-ethics-conduct-compliance/safeguarding-cases/:id -d '{}'
```
### `/training-completions`
```bash
curl -s "${H[@]}" $B/club-ethics-conduct-compliance/training-completions
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/club-ethics-conduct-compliance/training-completions -d '{"courseId": "22222222-2222-4222-8222-222222222201", "personId": "22222222-2222-4222-8222-222222222201"}'
curl -s "${H[@]}" $B/club-ethics-conduct-compliance/training-completions/:id
curl -s "${H[@]}" -X PATCH $B/club-ethics-conduct-compliance/training-completions/:id -d '{}'
```
### `/training-courses`
```bash
curl -s "${H[@]}" $B/club-ethics-conduct-compliance/training-courses
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/club-ethics-conduct-compliance/training-courses -d '{"title": "demo title"}'
curl -s "${H[@]}" $B/club-ethics-conduct-compliance/training-courses/:id
curl -s "${H[@]}" -X PATCH $B/club-ethics-conduct-compliance/training-courses/:id -d '{}'
```
### `/whistleblowing-reports`
```bash
curl -s "${H[@]}" $B/club-ethics-conduct-compliance/whistleblowing-reports
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/club-ethics-conduct-compliance/whistleblowing-reports -d '{"category": "demo category"}'
curl -s "${H[@]}" $B/club-ethics-conduct-compliance/whistleblowing-reports/:id
curl -s "${H[@]}" -X PATCH $B/club-ethics-conduct-compliance/whistleblowing-reports/:id -d '{}'
```

## club-events-hospitality-community-engagement

### `/appearances`
```bash
curl -s "${H[@]}" $B/club-events-hospitality-community-engagement/appearances
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/club-events-hospitality-community-engagement/appearances -d '{"playerId": "22222222-2222-4222-8222-222222222201", "commitmentType": "demo commitmentType"}'
curl -s "${H[@]}" $B/club-events-hospitality-community-engagement/appearances/:id
curl -s "${H[@]}" -X PATCH $B/club-events-hospitality-community-engagement/appearances/:id -d '{}'
curl -s "${H[@]}" -X POST $B/club-events-hospitality-community-engagement/appearances/:id/approve
curl -s "${H[@]}" -X POST $B/club-events-hospitality-community-engagement/appearances/:id/reject
```
### `/event-reports`
```bash
curl -s "${H[@]}" $B/club-events-hospitality-community-engagement/event-reports
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/club-events-hospitality-community-engagement/event-reports -d '{"eventId": "22222222-2222-4222-8222-222222222201", "title": "demo title"}'
curl -s "${H[@]}" $B/club-events-hospitality-community-engagement/event-reports/:id
curl -s "${H[@]}" -X PATCH $B/club-events-hospitality-community-engagement/event-reports/:id -d '{}'
```
### `/events`
```bash
curl -s "${H[@]}" $B/club-events-hospitality-community-engagement/events
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/club-events-hospitality-community-engagement/events -d '{"title": "demo title", "eventType": "demo eventType", "startsAt": "2026-12-12T15:00:00Z"}'
curl -s "${H[@]}" $B/club-events-hospitality-community-engagement/events/:id
curl -s "${H[@]}" -X PATCH $B/club-events-hospitality-community-engagement/events/:id -d '{}'
```
### `/expenditure`
```bash
curl -s "${H[@]}" $B/club-events-hospitality-community-engagement/expenditure
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/club-events-hospitality-community-engagement/expenditure -d '{"eventId": "22222222-2222-4222-8222-222222222201", "description": "demo description", "amount": 1}'
curl -s "${H[@]}" $B/club-events-hospitality-community-engagement/expenditure/:id
curl -s "${H[@]}" -X PATCH $B/club-events-hospitality-community-engagement/expenditure/:id -d '{}'
```
### `/guests`
```bash
curl -s "${H[@]}" $B/club-events-hospitality-community-engagement/guests
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/club-events-hospitality-community-engagement/guests -d '{"eventId": "22222222-2222-4222-8222-222222222201", "guestName": "demo guestName"}'
curl -s "${H[@]}" $B/club-events-hospitality-community-engagement/guests/:id
curl -s "${H[@]}" -X PATCH $B/club-events-hospitality-community-engagement/guests/:id -d '{}'
```
### `/hospitality-packages`
```bash
curl -s "${H[@]}" $B/club-events-hospitality-community-engagement/hospitality-packages
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/club-events-hospitality-community-engagement/hospitality-packages -d '{"name": "demo name"}'
curl -s "${H[@]}" $B/club-events-hospitality-community-engagement/hospitality-packages/:id
curl -s "${H[@]}" -X PATCH $B/club-events-hospitality-community-engagement/hospitality-packages/:id -d '{}'
```
### `/partners`
```bash
curl -s "${H[@]}" $B/club-events-hospitality-community-engagement/partners
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/club-events-hospitality-community-engagement/partners -d '{"name": "demo name"}'
curl -s "${H[@]}" $B/club-events-hospitality-community-engagement/partners/:id
curl -s "${H[@]}" -X PATCH $B/club-events-hospitality-community-engagement/partners/:id -d '{}'
```
### `/registrations`
```bash
curl -s "${H[@]}" $B/club-events-hospitality-community-engagement/registrations
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/club-events-hospitality-community-engagement/registrations -d '{"eventId": "22222222-2222-4222-8222-222222222201", "attendeeName": "demo attendeeName"}'
curl -s "${H[@]}" $B/club-events-hospitality-community-engagement/registrations/:id
curl -s "${H[@]}" -X PATCH $B/club-events-hospitality-community-engagement/registrations/:id -d '{}'
```

## club-knowledge-standard-operating-procedures

### `/acknowledgements`
```bash
curl -s "${H[@]}" $B/club-knowledge-standard-operating-procedures/acknowledgements
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/club-knowledge-standard-operating-procedures/acknowledgements -d '{"documentId": "22222222-2222-4222-8222-222222222201", "personId": "22222222-2222-4222-8222-222222222201"}'
curl -s "${H[@]}" $B/club-knowledge-standard-operating-procedures/acknowledgements/:id
curl -s "${H[@]}" -X PATCH $B/club-knowledge-standard-operating-procedures/acknowledgements/:id -d '{}'
```
### `/checklists`
```bash
curl -s "${H[@]}" $B/club-knowledge-standard-operating-procedures/checklists
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/club-knowledge-standard-operating-procedures/checklists -d '{"title": "demo title"}'
curl -s "${H[@]}" $B/club-knowledge-standard-operating-procedures/checklists/:id
curl -s "${H[@]}" -X PATCH $B/club-knowledge-standard-operating-procedures/checklists/:id -d '{}'
```
### `/document-versions`
```bash
curl -s "${H[@]}" $B/club-knowledge-standard-operating-procedures/document-versions
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/club-knowledge-standard-operating-procedures/document-versions -d '{"documentId": "22222222-2222-4222-8222-222222222201", "versionLabel": "demo versionLabel"}'
curl -s "${H[@]}" $B/club-knowledge-standard-operating-procedures/document-versions/:id
curl -s "${H[@]}" -X PATCH $B/club-knowledge-standard-operating-procedures/document-versions/:id -d '{}'
```
### `/documents`
```bash
curl -s "${H[@]}" $B/club-knowledge-standard-operating-procedures/documents
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/club-knowledge-standard-operating-procedures/documents -d '{"title": "demo title", "docType": "demo docType"}'
curl -s "${H[@]}" $B/club-knowledge-standard-operating-procedures/documents/:id
curl -s "${H[@]}" -X PATCH $B/club-knowledge-standard-operating-procedures/documents/:id -d '{}'
curl -s "${H[@]}" -X POST $B/club-knowledge-standard-operating-procedures/documents/:id/approve
curl -s "${H[@]}" -X POST $B/club-knowledge-standard-operating-procedures/documents/:id/reject
```
### `/procedures`
```bash
curl -s "${H[@]}" $B/club-knowledge-standard-operating-procedures/procedures
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/club-knowledge-standard-operating-procedures/procedures -d '{"title": "demo title", "category": "demo category"}'
curl -s "${H[@]}" $B/club-knowledge-standard-operating-procedures/procedures/:id
curl -s "${H[@]}" -X PATCH $B/club-knowledge-standard-operating-procedures/procedures/:id -d '{}'
curl -s "${H[@]}" -X POST $B/club-knowledge-standard-operating-procedures/procedures/:id/approve
curl -s "${H[@]}" -X POST $B/club-knowledge-standard-operating-procedures/procedures/:id/reject
```
### `/templates`
```bash
curl -s "${H[@]}" $B/club-knowledge-standard-operating-procedures/templates
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/club-knowledge-standard-operating-procedures/templates -d '{"title": "demo title", "templateType": "demo templateType"}'
curl -s "${H[@]}" $B/club-knowledge-standard-operating-procedures/templates/:id
curl -s "${H[@]}" -X PATCH $B/club-knowledge-standard-operating-procedures/templates/:id -d '{}'
```

## club-structure-hierarchy-governance

### `/board-reports`
```bash
curl -s "${H[@]}" $B/club-structure-hierarchy-governance/board-reports
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/club-structure-hierarchy-governance/board-reports -d '{"title": "demo title"}'
curl -s "${H[@]}" $B/club-structure-hierarchy-governance/board-reports/:id
curl -s "${H[@]}" -X PATCH $B/club-structure-hierarchy-governance/board-reports/:id -d '{}'
```
### `/decision-rights`
```bash
curl -s "${H[@]}" $B/club-structure-hierarchy-governance/decision-rights
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/club-structure-hierarchy-governance/decision-rights -d '{"decisionType": "demo decisionType", "roleId": "22222222-2222-4222-8222-222222222201"}'
curl -s "${H[@]}" $B/club-structure-hierarchy-governance/decision-rights/:id
curl -s "${H[@]}" -X PATCH $B/club-structure-hierarchy-governance/decision-rights/:id -d '{}'
```
### `/delegations`
```bash
curl -s "${H[@]}" $B/club-structure-hierarchy-governance/delegations
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/club-structure-hierarchy-governance/delegations -d '{"delegatorId": "22222222-2222-4222-8222-222222222201", "delegateId": "22222222-2222-4222-8222-222222222201", "scope": "demo scope"}'
curl -s "${H[@]}" $B/club-structure-hierarchy-governance/delegations/:id
curl -s "${H[@]}" -X PATCH $B/club-structure-hierarchy-governance/delegations/:id -d '{}'
curl -s "${H[@]}" -X POST $B/club-structure-hierarchy-governance/delegations/:id/approve
curl -s "${H[@]}" -X POST $B/club-structure-hierarchy-governance/delegations/:id/reject
```
### `/governance-calendar`
```bash
curl -s "${H[@]}" $B/club-structure-hierarchy-governance/governance-calendar
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/club-structure-hierarchy-governance/governance-calendar -d '{"title": "demo title", "dueOn": "2026-12-12"}'
curl -s "${H[@]}" $B/club-structure-hierarchy-governance/governance-calendar/:id
curl -s "${H[@]}" -X PATCH $B/club-structure-hierarchy-governance/governance-calendar/:id -d '{}'
```
### `/org-changes`
```bash
curl -s "${H[@]}" $B/club-structure-hierarchy-governance/org-changes
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/club-structure-hierarchy-governance/org-changes -d '{"changeType": "demo changeType"}'
curl -s "${H[@]}" $B/club-structure-hierarchy-governance/org-changes/:id
curl -s "${H[@]}" -X PATCH $B/club-structure-hierarchy-governance/org-changes/:id -d '{}'
```
### `/organisation-units`
```bash
curl -s "${H[@]}" $B/club-structure-hierarchy-governance/organisation-units
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/club-structure-hierarchy-governance/organisation-units -d '{"name": "demo name", "unitType": "demo unitType"}'
curl -s "${H[@]}" $B/club-structure-hierarchy-governance/organisation-units/:id
curl -s "${H[@]}" -X PATCH $B/club-structure-hierarchy-governance/organisation-units/:id -d '{}'
```
### `/policies`
```bash
curl -s "${H[@]}" $B/club-structure-hierarchy-governance/policies
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/club-structure-hierarchy-governance/policies -d '{"title": "demo title"}'
curl -s "${H[@]}" $B/club-structure-hierarchy-governance/policies/:id
curl -s "${H[@]}" -X PATCH $B/club-structure-hierarchy-governance/policies/:id -d '{}'
curl -s "${H[@]}" -X POST $B/club-structure-hierarchy-governance/policies/:id/approve
curl -s "${H[@]}" -X POST $B/club-structure-hierarchy-governance/policies/:id/reject
```
### `/raci-assignments`
```bash
curl -s "${H[@]}" $B/club-structure-hierarchy-governance/raci-assignments
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/club-structure-hierarchy-governance/raci-assignments -d '{"subject": "demo subject", "roleId": "22222222-2222-4222-8222-222222222201", "raciType": "demo raciType"}'
curl -s "${H[@]}" $B/club-structure-hierarchy-governance/raci-assignments/:id
curl -s "${H[@]}" -X PATCH $B/club-structure-hierarchy-governance/raci-assignments/:id -d '{}'
```
### `/role-assignments`
```bash
curl -s "${H[@]}" $B/club-structure-hierarchy-governance/role-assignments
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/club-structure-hierarchy-governance/role-assignments -d '{"roleId": "22222222-2222-4222-8222-222222222201", "personId": "22222222-2222-4222-8222-222222222201"}'
curl -s "${H[@]}" $B/club-structure-hierarchy-governance/role-assignments/:id
curl -s "${H[@]}" -X PATCH $B/club-structure-hierarchy-governance/role-assignments/:id -d '{}'
```
### `/roles`
```bash
curl -s "${H[@]}" $B/club-structure-hierarchy-governance/roles
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/club-structure-hierarchy-governance/roles -d '{"title": "demo title"}'
curl -s "${H[@]}" $B/club-structure-hierarchy-governance/roles/:id
curl -s "${H[@]}" -X PATCH $B/club-structure-hierarchy-governance/roles/:id -d '{}'
```

## coaching-training-management

### `/attendance`
```bash
curl -s "${H[@]}" $B/coaching-training-management/attendance
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/coaching-training-management/attendance -d '{"sessionId": "22222222-2222-4222-8222-222222222201", "playerId": "22222222-2222-4222-8222-222222222201"}'
curl -s "${H[@]}" $B/coaching-training-management/attendance/:id
curl -s "${H[@]}" -X PATCH $B/coaching-training-management/attendance/:id -d '{}'
```
### `/coach-assignments`
```bash
curl -s "${H[@]}" $B/coaching-training-management/coach-assignments
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/coaching-training-management/coach-assignments -d '{"sessionId": "22222222-2222-4222-8222-222222222201", "coachId": "22222222-2222-4222-8222-222222222201"}'
curl -s "${H[@]}" $B/coaching-training-management/coach-assignments/:id
curl -s "${H[@]}" -X PATCH $B/coaching-training-management/coach-assignments/:id -d '{}'
```
### `/development-objectives`
```bash
curl -s "${H[@]}" $B/coaching-training-management/development-objectives
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/coaching-training-management/development-objectives -d '{"playerId": "22222222-2222-4222-8222-222222222201", "objective": "demo objective"}'
curl -s "${H[@]}" $B/coaching-training-management/development-objectives/:id
curl -s "${H[@]}" -X PATCH $B/coaching-training-management/development-objectives/:id -d '{}'
```
### `/drills`
```bash
curl -s "${H[@]}" $B/coaching-training-management/drills
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/coaching-training-management/drills -d '{"name": "demo name"}'
curl -s "${H[@]}" $B/coaching-training-management/drills/:id
curl -s "${H[@]}" -X PATCH $B/coaching-training-management/drills/:id -d '{}'
```
### `/session-plans`
```bash
curl -s "${H[@]}" $B/coaching-training-management/session-plans
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/coaching-training-management/session-plans -d '{"sessionId": "22222222-2222-4222-8222-222222222201"}'
curl -s "${H[@]}" $B/coaching-training-management/session-plans/:id
curl -s "${H[@]}" -X PATCH $B/coaching-training-management/session-plans/:id -d '{}'
curl -s "${H[@]}" -X POST $B/coaching-training-management/session-plans/:id/approve
curl -s "${H[@]}" -X POST $B/coaching-training-management/session-plans/:id/reject
```
### `/sessions`
```bash
curl -s "${H[@]}" $B/coaching-training-management/sessions
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/coaching-training-management/sessions -d '{"title": "demo title", "sessionDate": "2026-12-12"}'
curl -s "${H[@]}" $B/coaching-training-management/sessions/:id
curl -s "${H[@]}" -X PATCH $B/coaching-training-management/sessions/:id -d '{}'
```
### `/training-groups`
```bash
curl -s "${H[@]}" $B/coaching-training-management/training-groups
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/coaching-training-management/training-groups -d '{"name": "demo name"}'
curl -s "${H[@]}" $B/coaching-training-management/training-groups/:id
curl -s "${H[@]}" -X PATCH $B/coaching-training-management/training-groups/:id -d '{}'
```
### `/training-programmes`
```bash
curl -s "${H[@]}" $B/coaching-training-management/training-programmes
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/coaching-training-management/training-programmes -d '{"title": "demo title", "startOn": "2026-12-12", "endOn": "2026-12-12"}'
curl -s "${H[@]}" $B/coaching-training-management/training-programmes/:id
curl -s "${H[@]}" -X PATCH $B/coaching-training-management/training-programmes/:id -d '{}'
```

## communication-internal-collaboration

### `/acknowledgements`
```bash
curl -s "${H[@]}" $B/communication-internal-collaboration/acknowledgements
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/communication-internal-collaboration/acknowledgements -d '{"title": "demo title"}'
curl -s "${H[@]}" $B/communication-internal-collaboration/acknowledgements/:id
curl -s "${H[@]}" -X PATCH $B/communication-internal-collaboration/acknowledgements/:id -d '{}'
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/communication-internal-collaboration/acknowledgements/:id/acknowledge
```
### `/action-items`
```bash
curl -s "${H[@]}" $B/communication-internal-collaboration/action-items
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/communication-internal-collaboration/action-items -d '{"title": "demo title"}'
curl -s "${H[@]}" $B/communication-internal-collaboration/action-items/:id
curl -s "${H[@]}" -X PATCH $B/communication-internal-collaboration/action-items/:id -d '{}'
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/communication-internal-collaboration/action-items/:id/complete
```
### `/announcements`
```bash
curl -s "${H[@]}" $B/communication-internal-collaboration/announcements
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/communication-internal-collaboration/announcements -d '{"title": "demo title"}'
curl -s "${H[@]}" $B/communication-internal-collaboration/announcements/:id
curl -s "${H[@]}" -X PATCH $B/communication-internal-collaboration/announcements/:id -d '{}'
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/communication-internal-collaboration/announcements/:id/approve
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/communication-internal-collaboration/announcements/:id/publish
```
### `/escalations`
```bash
curl -s "${H[@]}" $B/communication-internal-collaboration/escalations
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/communication-internal-collaboration/escalations -d '{"title": "demo title"}'
curl -s "${H[@]}" $B/communication-internal-collaboration/escalations/:id
curl -s "${H[@]}" -X PATCH $B/communication-internal-collaboration/escalations/:id -d '{}'
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/communication-internal-collaboration/escalations/:id/resolve
```
### `/meetings`
```bash
curl -s "${H[@]}" $B/communication-internal-collaboration/meetings
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/communication-internal-collaboration/meetings -d '{"title": "demo title"}'
curl -s "${H[@]}" $B/communication-internal-collaboration/meetings/:id
curl -s "${H[@]}" -X PATCH $B/communication-internal-collaboration/meetings/:id -d '{}'
```
### `/message-threads`
```bash
curl -s "${H[@]}" $B/communication-internal-collaboration/message-threads
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/communication-internal-collaboration/message-threads -d '{"title": "demo title"}'
curl -s "${H[@]}" $B/communication-internal-collaboration/message-threads/:id
curl -s "${H[@]}" -X PATCH $B/communication-internal-collaboration/message-threads/:id -d '{}'
```
### `/shared-documents`
```bash
curl -s "${H[@]}" $B/communication-internal-collaboration/shared-documents
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/communication-internal-collaboration/shared-documents -d '{"title": "demo title"}'
curl -s "${H[@]}" $B/communication-internal-collaboration/shared-documents/:id
curl -s "${H[@]}" -X PATCH $B/communication-internal-collaboration/shared-documents/:id -d '{}'
```

## contracts-transfers-registration

### `/agents`
```bash
curl -s "${H[@]}" $B/contracts-transfers-registration/agents
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/contracts-transfers-registration/agents -d '{"title": "demo title"}'
curl -s "${H[@]}" $B/contracts-transfers-registration/agents/:id
curl -s "${H[@]}" -X PATCH $B/contracts-transfers-registration/agents/:id -d '{}'
```
### `/contracts`
```bash
curl -s "${H[@]}" $B/contracts-transfers-registration/contracts
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/contracts-transfers-registration/contracts -d '{"title": "demo title"}'
curl -s "${H[@]}" $B/contracts-transfers-registration/contracts/:id
curl -s "${H[@]}" -X PATCH $B/contracts-transfers-registration/contracts/:id -d '{}'
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/contracts-transfers-registration/contracts/:id/approve
```
### `/loans`
```bash
curl -s "${H[@]}" $B/contracts-transfers-registration/loans
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/contracts-transfers-registration/loans -d '{"title": "demo title"}'
curl -s "${H[@]}" $B/contracts-transfers-registration/loans/:id
curl -s "${H[@]}" -X PATCH $B/contracts-transfers-registration/loans/:id -d '{}'
```
### `/obligations`
```bash
curl -s "${H[@]}" $B/contracts-transfers-registration/obligations
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/contracts-transfers-registration/obligations -d '{"title": "demo title"}'
curl -s "${H[@]}" $B/contracts-transfers-registration/obligations/:id
curl -s "${H[@]}" -X PATCH $B/contracts-transfers-registration/obligations/:id -d '{}'
```
### `/registrations`
```bash
curl -s "${H[@]}" $B/contracts-transfers-registration/registrations
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/contracts-transfers-registration/registrations -d '{"title": "demo title"}'
curl -s "${H[@]}" $B/contracts-transfers-registration/registrations/:id
curl -s "${H[@]}" -X PATCH $B/contracts-transfers-registration/registrations/:id -d '{}'
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/contracts-transfers-registration/registrations/:id/submit
```
### `/renewals`
```bash
curl -s "${H[@]}" $B/contracts-transfers-registration/renewals
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/contracts-transfers-registration/renewals -d '{"title": "demo title"}'
curl -s "${H[@]}" $B/contracts-transfers-registration/renewals/:id
curl -s "${H[@]}" -X PATCH $B/contracts-transfers-registration/renewals/:id -d '{}'
```
### `/transfer-windows`
```bash
curl -s "${H[@]}" $B/contracts-transfers-registration/transfer-windows
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/contracts-transfers-registration/transfer-windows -d '{"title": "demo title"}'
curl -s "${H[@]}" $B/contracts-transfers-registration/transfer-windows/:id
curl -s "${H[@]}" -X PATCH $B/contracts-transfers-registration/transfer-windows/:id -d '{}'
```
### `/transfers`
```bash
curl -s "${H[@]}" $B/contracts-transfers-registration/transfers
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/contracts-transfers-registration/transfers -d '{"title": "demo title"}'
curl -s "${H[@]}" $B/contracts-transfers-registration/transfers/:id
curl -s "${H[@]}" -X PATCH $B/contracts-transfers-registration/transfers/:id -d '{}'
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/contracts-transfers-registration/transfers/:id/approve
```
### `/work-permits`
```bash
curl -s "${H[@]}" $B/contracts-transfers-registration/work-permits
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/contracts-transfers-registration/work-permits -d '{"title": "demo title"}'
curl -s "${H[@]}" $B/contracts-transfers-registration/work-permits/:id
curl -s "${H[@]}" -X PATCH $B/contracts-transfers-registration/work-permits/:id -d '{}'
```

## cross-department-dependency-engine

### `/dependencies`
```bash
curl -s "${H[@]}" $B/cross-department-dependency-engine/dependencies
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/cross-department-dependency-engine/dependencies -d '{"title": "demo title"}'
curl -s "${H[@]}" $B/cross-department-dependency-engine/dependencies/:id
curl -s "${H[@]}" -X PATCH $B/cross-department-dependency-engine/dependencies/:id -d '{}'
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/cross-department-dependency-engine/dependencies/:id/resolve
```
### `/dependency-rules`
```bash
curl -s "${H[@]}" $B/cross-department-dependency-engine/dependency-rules
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/cross-department-dependency-engine/dependency-rules -d '{"title": "demo title"}'
curl -s "${H[@]}" $B/cross-department-dependency-engine/dependency-rules/:id
curl -s "${H[@]}" -X PATCH $B/cross-department-dependency-engine/dependency-rules/:id -d '{}'
```
### `/event-types`
```bash
curl -s "${H[@]}" $B/cross-department-dependency-engine/event-types
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/cross-department-dependency-engine/event-types -d '{"title": "demo title"}'
curl -s "${H[@]}" $B/cross-department-dependency-engine/event-types/:id
curl -s "${H[@]}" -X PATCH $B/cross-department-dependency-engine/event-types/:id -d '{}'
```
### `/occurrences`
```bash
curl -s "${H[@]}" $B/cross-department-dependency-engine/occurrences
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/cross-department-dependency-engine/occurrences -d '{"title": "demo title"}'
curl -s "${H[@]}" $B/cross-department-dependency-engine/occurrences/:id
curl -s "${H[@]}" -X PATCH $B/cross-department-dependency-engine/occurrences/:id -d '{}'
```

## department-management

### `/cross-department-requests`
```bash
curl -s "${H[@]}" $B/department-management/cross-department-requests
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/department-management/cross-department-requests -d '{"fromDepartmentId": "22222222-2222-4222-8222-222222222201", "toDepartmentId": "22222222-2222-4222-8222-222222222201", "title": "demo title"}'
curl -s "${H[@]}" $B/department-management/cross-department-requests/:id
curl -s "${H[@]}" -X PATCH $B/department-management/cross-department-requests/:id -d '{}'
```
### `/departments`
```bash
curl -s "${H[@]}" $B/department-management/departments
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/department-management/departments -d '{"name": "demo name", "code": "demo code"}'
curl -s "${H[@]}" $B/department-management/departments/:id
curl -s "${H[@]}" -X PATCH $B/department-management/departments/:id -d '{}'
```
### `/members`
```bash
curl -s "${H[@]}" $B/department-management/members
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/department-management/members -d '{"departmentId": "22222222-2222-4222-8222-222222222201", "personId": "22222222-2222-4222-8222-222222222201"}'
curl -s "${H[@]}" $B/department-management/members/:id
curl -s "${H[@]}" -X PATCH $B/department-management/members/:id -d '{}'
```
### `/objectives`
```bash
curl -s "${H[@]}" $B/department-management/objectives
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/department-management/objectives -d '{"departmentId": "22222222-2222-4222-8222-222222222201", "title": "demo title"}'
curl -s "${H[@]}" $B/department-management/objectives/:id
curl -s "${H[@]}" -X PATCH $B/department-management/objectives/:id -d '{}'
```
### `/responsibilities`
```bash
curl -s "${H[@]}" $B/department-management/responsibilities
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/department-management/responsibilities -d '{"departmentId": "22222222-2222-4222-8222-222222222201", "title": "demo title"}'
curl -s "${H[@]}" $B/department-management/responsibilities/:id
curl -s "${H[@]}" -X PATCH $B/department-management/responsibilities/:id -d '{}'
```

## facilities-infrastructure-maintenance

### `/assets`
```bash
curl -s "${H[@]}" $B/facilities-infrastructure-maintenance/assets
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/facilities-infrastructure-maintenance/assets -d '{"name": "demo name"}'
curl -s "${H[@]}" $B/facilities-infrastructure-maintenance/assets/:id
curl -s "${H[@]}" -X PATCH $B/facilities-infrastructure-maintenance/assets/:id -d '{}'
```
### `/bookings`
```bash
curl -s "${H[@]}" $B/facilities-infrastructure-maintenance/bookings
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/facilities-infrastructure-maintenance/bookings -d '{"facilityId": "22222222-2222-4222-8222-222222222201", "title": "demo title", "startsAt": "2026-12-12T15:00:00Z", "endsAt": "2026-12-12T15:00:00Z"}'
curl -s "${H[@]}" $B/facilities-infrastructure-maintenance/bookings/:id
curl -s "${H[@]}" -X PATCH $B/facilities-infrastructure-maintenance/bookings/:id -d '{}'
curl -s "${H[@]}" -X POST $B/facilities-infrastructure-maintenance/bookings/:id/approve
curl -s "${H[@]}" -X POST $B/facilities-infrastructure-maintenance/bookings/:id/reject
```
### `/cleaning-schedules`
```bash
curl -s "${H[@]}" $B/facilities-infrastructure-maintenance/cleaning-schedules
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/facilities-infrastructure-maintenance/cleaning-schedules -d '{"facilityId": "22222222-2222-4222-8222-222222222201", "task": "demo task"}'
curl -s "${H[@]}" $B/facilities-infrastructure-maintenance/cleaning-schedules/:id
curl -s "${H[@]}" -X PATCH $B/facilities-infrastructure-maintenance/cleaning-schedules/:id -d '{}'
```
### `/contractors`
```bash
curl -s "${H[@]}" $B/facilities-infrastructure-maintenance/contractors
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/facilities-infrastructure-maintenance/contractors -d '{"name": "demo name"}'
curl -s "${H[@]}" $B/facilities-infrastructure-maintenance/contractors/:id
curl -s "${H[@]}" -X PATCH $B/facilities-infrastructure-maintenance/contractors/:id -d '{}'
```
### `/facilities`
```bash
curl -s "${H[@]}" $B/facilities-infrastructure-maintenance/facilities
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/facilities-infrastructure-maintenance/facilities -d '{"name": "demo name", "facilityType": "demo facilityType"}'
curl -s "${H[@]}" $B/facilities-infrastructure-maintenance/facilities/:id
curl -s "${H[@]}" -X PATCH $B/facilities-infrastructure-maintenance/facilities/:id -d '{}'
```
### `/incidents`
```bash
curl -s "${H[@]}" $B/facilities-infrastructure-maintenance/incidents
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/facilities-infrastructure-maintenance/incidents -d '{"title": "demo title"}'
curl -s "${H[@]}" $B/facilities-infrastructure-maintenance/incidents/:id
curl -s "${H[@]}" -X PATCH $B/facilities-infrastructure-maintenance/incidents/:id -d '{}'
```
### `/inspections`
```bash
curl -s "${H[@]}" $B/facilities-infrastructure-maintenance/inspections
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/facilities-infrastructure-maintenance/inspections -d '{"facilityId": "22222222-2222-4222-8222-222222222201", "inspectionType": "demo inspectionType"}'
curl -s "${H[@]}" $B/facilities-infrastructure-maintenance/inspections/:id
curl -s "${H[@]}" -X PATCH $B/facilities-infrastructure-maintenance/inspections/:id -d '{}'
```
### `/maintenance-schedules`
```bash
curl -s "${H[@]}" $B/facilities-infrastructure-maintenance/maintenance-schedules
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/facilities-infrastructure-maintenance/maintenance-schedules -d '{"facilityId": "22222222-2222-4222-8222-222222222201", "task": "demo task"}'
curl -s "${H[@]}" $B/facilities-infrastructure-maintenance/maintenance-schedules/:id
curl -s "${H[@]}" -X PATCH $B/facilities-infrastructure-maintenance/maintenance-schedules/:id -d '{}'
```
### `/repair-requests`
```bash
curl -s "${H[@]}" $B/facilities-infrastructure-maintenance/repair-requests
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/facilities-infrastructure-maintenance/repair-requests -d '{"title": "demo title"}'
curl -s "${H[@]}" $B/facilities-infrastructure-maintenance/repair-requests/:id
curl -s "${H[@]}" -X PATCH $B/facilities-infrastructure-maintenance/repair-requests/:id -d '{}'
```
### `/vehicles`
```bash
curl -s "${H[@]}" $B/facilities-infrastructure-maintenance/vehicles
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/facilities-infrastructure-maintenance/vehicles -d '{"registration": "demo registration", "vehicleType": "demo vehicleType"}'
curl -s "${H[@]}" $B/facilities-infrastructure-maintenance/vehicles/:id
curl -s "${H[@]}" -X PATCH $B/facilities-infrastructure-maintenance/vehicles/:id -d '{}'
```

## finance-budgets-club-expenditure

### `/budget-lines`
```bash
curl -s "${H[@]}" $B/finance-budgets-club-expenditure/budget-lines
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/finance-budgets-club-expenditure/budget-lines -d '{"budgetId": "22222222-2222-4222-8222-222222222201", "category": "demo category", "plannedAmount": 1}'
curl -s "${H[@]}" $B/finance-budgets-club-expenditure/budget-lines/:id
curl -s "${H[@]}" -X PATCH $B/finance-budgets-club-expenditure/budget-lines/:id -d '{}'
```
### `/budgets`
```bash
curl -s "${H[@]}" $B/finance-budgets-club-expenditure/budgets
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/finance-budgets-club-expenditure/budgets -d '{"name": "demo name", "fiscalYear": "demo fiscalYear", "amount": 1}'
curl -s "${H[@]}" $B/finance-budgets-club-expenditure/budgets/:id
curl -s "${H[@]}" -X PATCH $B/finance-budgets-club-expenditure/budgets/:id -d '{}'
curl -s "${H[@]}" -X POST $B/finance-budgets-club-expenditure/budgets/:id/approve
curl -s "${H[@]}" -X POST $B/finance-budgets-club-expenditure/budgets/:id/reject
```
### `/expenditures`
```bash
curl -s "${H[@]}" $B/finance-budgets-club-expenditure/expenditures
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/finance-budgets-club-expenditure/expenditures -d '{"category": "demo category", "amount": 1}'
curl -s "${H[@]}" $B/finance-budgets-club-expenditure/expenditures/:id
curl -s "${H[@]}" -X PATCH $B/finance-budgets-club-expenditure/expenditures/:id -d '{}'
```
### `/expense-reports`
```bash
curl -s "${H[@]}" $B/finance-budgets-club-expenditure/expense-reports
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/finance-budgets-club-expenditure/expense-reports -d '{"submitterId": "22222222-2222-4222-8222-222222222201", "title": "demo title"}'
curl -s "${H[@]}" $B/finance-budgets-club-expenditure/expense-reports/:id
curl -s "${H[@]}" -X PATCH $B/finance-budgets-club-expenditure/expense-reports/:id -d '{}'
curl -s "${H[@]}" -X POST $B/finance-budgets-club-expenditure/expense-reports/:id/approve
curl -s "${H[@]}" -X POST $B/finance-budgets-club-expenditure/expense-reports/:id/reject
```
### `/financial-reports`
```bash
curl -s "${H[@]}" $B/finance-budgets-club-expenditure/financial-reports
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/finance-budgets-club-expenditure/financial-reports -d '{"title": "demo title"}'
curl -s "${H[@]}" $B/finance-budgets-club-expenditure/financial-reports/:id
curl -s "${H[@]}" -X PATCH $B/finance-budgets-club-expenditure/financial-reports/:id -d '{}'
```
### `/fine-fund-ledger`
```bash
curl -s "${H[@]}" $B/finance-budgets-club-expenditure/fine-fund-ledger
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/finance-budgets-club-expenditure/fine-fund-ledger -d '{"entryType": "demo entryType", "amount": 1}'
curl -s "${H[@]}" $B/finance-budgets-club-expenditure/fine-fund-ledger/:id
curl -s "${H[@]}" -X PATCH $B/finance-budgets-club-expenditure/fine-fund-ledger/:id -d '{}'
```
### `/invoices`
```bash
curl -s "${H[@]}" $B/finance-budgets-club-expenditure/invoices
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/finance-budgets-club-expenditure/invoices -d '{"invoiceRef": "demo invoiceRef", "amount": 1}'
curl -s "${H[@]}" $B/finance-budgets-club-expenditure/invoices/:id
curl -s "${H[@]}" -X PATCH $B/finance-budgets-club-expenditure/invoices/:id -d '{}'
curl -s "${H[@]}" -X POST $B/finance-budgets-club-expenditure/invoices/:id/approve
curl -s "${H[@]}" -X POST $B/finance-budgets-club-expenditure/invoices/:id/reject
```
### `/purchase-requests`
```bash
curl -s "${H[@]}" $B/finance-budgets-club-expenditure/purchase-requests
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/finance-budgets-club-expenditure/purchase-requests -d '{"title": "demo title", "amount": 1}'
curl -s "${H[@]}" $B/finance-budgets-club-expenditure/purchase-requests/:id
curl -s "${H[@]}" -X PATCH $B/finance-budgets-club-expenditure/purchase-requests/:id -d '{}'
curl -s "${H[@]}" -X POST $B/finance-budgets-club-expenditure/purchase-requests/:id/approve
curl -s "${H[@]}" -X POST $B/finance-budgets-club-expenditure/purchase-requests/:id/reject
```
### `/suppliers`
```bash
curl -s "${H[@]}" $B/finance-budgets-club-expenditure/suppliers
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/finance-budgets-club-expenditure/suppliers -d '{"name": "demo name"}'
curl -s "${H[@]}" $B/finance-budgets-club-expenditure/suppliers/:id
curl -s "${H[@]}" -X PATCH $B/finance-budgets-club-expenditure/suppliers/:id -d '{}'
```

## fixture-matchweek-manager

### `/competitions`
```bash
curl -s "${H[@]}" $B/fixture-matchweek-manager/competitions
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/fixture-matchweek-manager/competitions -d '{"name": "demo name", "season": "demo season"}'
curl -s "${H[@]}" $B/fixture-matchweek-manager/competitions/:id
curl -s "${H[@]}" -X PATCH $B/fixture-matchweek-manager/competitions/:id -d '{}'
```
### `/fixtures`
```bash
curl -s "${H[@]}" $B/fixture-matchweek-manager/fixtures
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/fixture-matchweek-manager/fixtures -d '{"opponent": "demo opponent", "kickoffAt": "2026-12-12T15:00:00Z"}'
curl -s "${H[@]}" $B/fixture-matchweek-manager/fixtures/:id
curl -s "${H[@]}" -X PATCH $B/fixture-matchweek-manager/fixtures/:id -d '{}'
```
### `/kickoff-changes`
```bash
curl -s "${H[@]}" $B/fixture-matchweek-manager/kickoff-changes
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/fixture-matchweek-manager/kickoff-changes -d '{"fixtureId": "22222222-2222-4222-8222-222222222201", "newKickoff": "2026-12-12T15:00:00Z"}'
curl -s "${H[@]}" $B/fixture-matchweek-manager/kickoff-changes/:id
curl -s "${H[@]}" -X PATCH $B/fixture-matchweek-manager/kickoff-changes/:id -d '{}'
```
### `/match-reports`
```bash
curl -s "${H[@]}" $B/fixture-matchweek-manager/match-reports
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/fixture-matchweek-manager/match-reports -d '{"fixtureId": "22222222-2222-4222-8222-222222222201"}'
curl -s "${H[@]}" $B/fixture-matchweek-manager/match-reports/:id
curl -s "${H[@]}" -X PATCH $B/fixture-matchweek-manager/match-reports/:id -d '{}'
```
### `/matchday-squads`
```bash
curl -s "${H[@]}" $B/fixture-matchweek-manager/matchday-squads
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/fixture-matchweek-manager/matchday-squads -d '{"fixtureId": "22222222-2222-4222-8222-222222222201", "playerId": "22222222-2222-4222-8222-222222222201"}'
curl -s "${H[@]}" $B/fixture-matchweek-manager/matchday-squads/:id
curl -s "${H[@]}" -X PATCH $B/fixture-matchweek-manager/matchday-squads/:id -d '{}'
curl -s "${H[@]}" -X POST $B/fixture-matchweek-manager/matchday-squads/:id/approve
curl -s "${H[@]}" -X POST $B/fixture-matchweek-manager/matchday-squads/:id/reject
```
### `/matchweek-tasks`
```bash
curl -s "${H[@]}" $B/fixture-matchweek-manager/matchweek-tasks
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/fixture-matchweek-manager/matchweek-tasks -d '{"matchweekId": "22222222-2222-4222-8222-222222222201", "title": "demo title"}'
curl -s "${H[@]}" $B/fixture-matchweek-manager/matchweek-tasks/:id
curl -s "${H[@]}" -X PATCH $B/fixture-matchweek-manager/matchweek-tasks/:id -d '{}'
```
### `/matchweeks`
```bash
curl -s "${H[@]}" $B/fixture-matchweek-manager/matchweeks
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/fixture-matchweek-manager/matchweeks -d '{"label": "demo label", "startsOn": "2026-12-12", "endsOn": "2026-12-12"}'
curl -s "${H[@]}" $B/fixture-matchweek-manager/matchweeks/:id
curl -s "${H[@]}" -X PATCH $B/fixture-matchweek-manager/matchweeks/:id -d '{}'
```

## injury-management-rehabilitation

### `/assessments`
```bash
curl -s "${H[@]}" $B/injury-management-rehabilitation/assessments
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/injury-management-rehabilitation/assessments -d '{"injuryId": "22222222-2222-4222-8222-222222222201", "scheduledAt": "2026-12-12T15:00:00Z"}'
curl -s "${H[@]}" $B/injury-management-rehabilitation/assessments/:id
curl -s "${H[@]}" -X PATCH $B/injury-management-rehabilitation/assessments/:id -d '{}'
```
### `/availability`
```bash
curl -s "${H[@]}" $B/injury-management-rehabilitation/availability
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/injury-management-rehabilitation/availability -d '{"playerId": "22222222-2222-4222-8222-222222222201", "availabilityStatus": "demo availabilityStatus"}'
curl -s "${H[@]}" $B/injury-management-rehabilitation/availability/:id
curl -s "${H[@]}" -X PATCH $B/injury-management-rehabilitation/availability/:id -d '{}'
```
### `/clearances`
```bash
curl -s "${H[@]}" $B/injury-management-rehabilitation/clearances
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/injury-management-rehabilitation/clearances -d '{"injuryId": "22222222-2222-4222-8222-222222222201", "playerId": "22222222-2222-4222-8222-222222222201"}'
curl -s "${H[@]}" $B/injury-management-rehabilitation/clearances/:id
curl -s "${H[@]}" -X PATCH $B/injury-management-rehabilitation/clearances/:id -d '{}'
curl -s "${H[@]}" -X POST $B/injury-management-rehabilitation/clearances/:id/approve
curl -s "${H[@]}" -X POST $B/injury-management-rehabilitation/clearances/:id/reject
```
### `/injuries`
```bash
curl -s "${H[@]}" $B/injury-management-rehabilitation/injuries
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/injury-management-rehabilitation/injuries -d '{"playerId": "22222222-2222-4222-8222-222222222201", "occurredOn": "2026-12-12"}'
curl -s "${H[@]}" $B/injury-management-rehabilitation/injuries/:id
curl -s "${H[@]}" -X PATCH $B/injury-management-rehabilitation/injuries/:id -d '{}'
```
### `/milestones`
```bash
curl -s "${H[@]}" $B/injury-management-rehabilitation/milestones
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/injury-management-rehabilitation/milestones -d '{"injuryId": "22222222-2222-4222-8222-222222222201", "title": "demo title"}'
curl -s "${H[@]}" $B/injury-management-rehabilitation/milestones/:id
curl -s "${H[@]}" -X PATCH $B/injury-management-rehabilitation/milestones/:id -d '{}'
```
### `/rehab-plans`
```bash
curl -s "${H[@]}" $B/injury-management-rehabilitation/rehab-plans
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/injury-management-rehabilitation/rehab-plans -d '{"injuryId": "22222222-2222-4222-8222-222222222201", "title": "demo title"}'
curl -s "${H[@]}" $B/injury-management-rehabilitation/rehab-plans/:id
curl -s "${H[@]}" -X PATCH $B/injury-management-rehabilitation/rehab-plans/:id -d '{}'
```
### `/rehab-sessions`
```bash
curl -s "${H[@]}" $B/injury-management-rehabilitation/rehab-sessions
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/injury-management-rehabilitation/rehab-sessions -d '{"rehabPlanId": "22222222-2222-4222-8222-222222222201", "scheduledAt": "2026-12-12T15:00:00Z"}'
curl -s "${H[@]}" $B/injury-management-rehabilitation/rehab-sessions/:id
curl -s "${H[@]}" -X PATCH $B/injury-management-rehabilitation/rehab-sessions/:id -d '{}'
```
### `/reports`
```bash
curl -s "${H[@]}" $B/injury-management-rehabilitation/reports
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/injury-management-rehabilitation/reports -d '{"title": "demo title"}'
curl -s "${H[@]}" $B/injury-management-rehabilitation/reports/:id
curl -s "${H[@]}" -X PATCH $B/injury-management-rehabilitation/reports/:id -d '{}'
```
### `/return-to-training`
```bash
curl -s "${H[@]}" $B/injury-management-rehabilitation/return-to-training
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/injury-management-rehabilitation/return-to-training -d '{"injuryId": "22222222-2222-4222-8222-222222222201", "stage": "demo stage"}'
curl -s "${H[@]}" $B/injury-management-rehabilitation/return-to-training/:id
curl -s "${H[@]}" -X PATCH $B/injury-management-rehabilitation/return-to-training/:id -d '{}'
```
### `/staff-assignments`
```bash
curl -s "${H[@]}" $B/injury-management-rehabilitation/staff-assignments
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/injury-management-rehabilitation/staff-assignments -d '{"injuryId": "22222222-2222-4222-8222-222222222201", "staffId": "22222222-2222-4222-8222-222222222201"}'
curl -s "${H[@]}" $B/injury-management-rehabilitation/staff-assignments/:id
curl -s "${H[@]}" -X PATCH $B/injury-management-rehabilitation/staff-assignments/:id -d '{}'
```
### `/training-restrictions`
```bash
curl -s "${H[@]}" $B/injury-management-rehabilitation/training-restrictions
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/injury-management-rehabilitation/training-restrictions -d '{"playerId": "22222222-2222-4222-8222-222222222201", "permittedActivity": "demo permittedActivity"}'
curl -s "${H[@]}" $B/injury-management-rehabilitation/training-restrictions/:id
curl -s "${H[@]}" -X PATCH $B/injury-management-rehabilitation/training-restrictions/:id -d '{}'
```
### `/treatment-plans`
```bash
curl -s "${H[@]}" $B/injury-management-rehabilitation/treatment-plans
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/injury-management-rehabilitation/treatment-plans -d '{"injuryId": "22222222-2222-4222-8222-222222222201"}'
curl -s "${H[@]}" $B/injury-management-rehabilitation/treatment-plans/:id
curl -s "${H[@]}" -X PATCH $B/injury-management-rehabilitation/treatment-plans/:id -d '{}'
```

## kit-equipment-management

### `/issues`
```bash
curl -s "${H[@]}" $B/kit-equipment-management/issues
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/kit-equipment-management/issues -d '{"itemId": "22222222-2222-4222-8222-222222222201", "issuedToId": "22222222-2222-4222-8222-222222222201"}'
curl -s "${H[@]}" $B/kit-equipment-management/issues/:id
curl -s "${H[@]}" -X PATCH $B/kit-equipment-management/issues/:id -d '{}'
```
### `/items`
```bash
curl -s "${H[@]}" $B/kit-equipment-management/items
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/kit-equipment-management/items -d '{"name": "demo name", "category": "demo category"}'
curl -s "${H[@]}" $B/kit-equipment-management/items/:id
curl -s "${H[@]}" -X PATCH $B/kit-equipment-management/items/:id -d '{}'
```
### `/laundry-batches`
```bash
curl -s "${H[@]}" $B/kit-equipment-management/laundry-batches
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/kit-equipment-management/laundry-batches -d '{"label": "demo label"}'
curl -s "${H[@]}" $B/kit-equipment-management/laundry-batches/:id
curl -s "${H[@]}" -X PATCH $B/kit-equipment-management/laundry-batches/:id -d '{}'
```
### `/matchday-kit-plans`
```bash
curl -s "${H[@]}" $B/kit-equipment-management/matchday-kit-plans
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/kit-equipment-management/matchday-kit-plans -d '{"fixtureId": "22222222-2222-4222-8222-222222222201", "kitType": "demo kitType"}'
curl -s "${H[@]}" $B/kit-equipment-management/matchday-kit-plans/:id
curl -s "${H[@]}" -X PATCH $B/kit-equipment-management/matchday-kit-plans/:id -d '{}'
```
### `/orders`
```bash
curl -s "${H[@]}" $B/kit-equipment-management/orders
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/kit-equipment-management/orders -d '{"supplier": "demo supplier", "description": "demo description"}'
curl -s "${H[@]}" $B/kit-equipment-management/orders/:id
curl -s "${H[@]}" -X PATCH $B/kit-equipment-management/orders/:id -d '{}'
curl -s "${H[@]}" -X POST $B/kit-equipment-management/orders/:id/approve
curl -s "${H[@]}" -X POST $B/kit-equipment-management/orders/:id/reject
```
### `/readiness-checklists`
```bash
curl -s "${H[@]}" $B/kit-equipment-management/readiness-checklists
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/kit-equipment-management/readiness-checklists -d '{"title": "demo title"}'
curl -s "${H[@]}" $B/kit-equipment-management/readiness-checklists/:id
curl -s "${H[@]}" -X PATCH $B/kit-equipment-management/readiness-checklists/:id -d '{}'
```
### `/repairs`
```bash
curl -s "${H[@]}" $B/kit-equipment-management/repairs
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/kit-equipment-management/repairs -d '{"itemId": "22222222-2222-4222-8222-222222222201", "issue": "demo issue"}'
curl -s "${H[@]}" $B/kit-equipment-management/repairs/:id
curl -s "${H[@]}" -X PATCH $B/kit-equipment-management/repairs/:id -d '{}'
```
### `/stock-levels`
```bash
curl -s "${H[@]}" $B/kit-equipment-management/stock-levels
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/kit-equipment-management/stock-levels -d '{"itemId": "22222222-2222-4222-8222-222222222201", "quantity": 1}'
curl -s "${H[@]}" $B/kit-equipment-management/stock-levels/:id
curl -s "${H[@]}" -X PATCH $B/kit-equipment-management/stock-levels/:id -d '{}'
```

## match-officials-competition-administration

### `/admin-reports`
```bash
curl -s "${H[@]}" $B/match-officials-competition-administration/admin-reports
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/match-officials-competition-administration/admin-reports -d '{"title": "demo title"}'
curl -s "${H[@]}" $B/match-officials-competition-administration/admin-reports/:id
curl -s "${H[@]}" -X PATCH $B/match-officials-competition-administration/admin-reports/:id -d '{}'
```
### `/appeal-deadlines`
```bash
curl -s "${H[@]}" $B/match-officials-competition-administration/appeal-deadlines
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/match-officials-competition-administration/appeal-deadlines -d '{"noticeId": "22222222-2222-4222-8222-222222222201", "dueOn": "2026-12-12"}'
curl -s "${H[@]}" $B/match-officials-competition-administration/appeal-deadlines/:id
curl -s "${H[@]}" -X PATCH $B/match-officials-competition-administration/appeal-deadlines/:id -d '{}'
```
### `/competition-registrations`
```bash
curl -s "${H[@]}" $B/match-officials-competition-administration/competition-registrations
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/match-officials-competition-administration/competition-registrations -d '{"competition": "demo competition", "season": "demo season"}'
curl -s "${H[@]}" $B/match-officials-competition-administration/competition-registrations/:id
curl -s "${H[@]}" -X PATCH $B/match-officials-competition-administration/competition-registrations/:id -d '{}'
```
### `/competition-rules`
```bash
curl -s "${H[@]}" $B/match-officials-competition-administration/competition-rules
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/match-officials-competition-administration/competition-rules -d '{"competition": "demo competition", "ruleKey": "demo ruleKey", "version": "demo version"}'
curl -s "${H[@]}" $B/match-officials-competition-administration/competition-rules/:id
curl -s "${H[@]}" -X PATCH $B/match-officials-competition-administration/competition-rules/:id -d '{}'
curl -s "${H[@]}" -X POST $B/match-officials-competition-administration/competition-rules/:id/approve
curl -s "${H[@]}" -X POST $B/match-officials-competition-administration/competition-rules/:id/reject
```
### `/correspondence`
```bash
curl -s "${H[@]}" $B/match-officials-competition-administration/correspondence
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/match-officials-competition-administration/correspondence -d '{"subject": "demo subject"}'
curl -s "${H[@]}" $B/match-officials-competition-administration/correspondence/:id
curl -s "${H[@]}" -X PATCH $B/match-officials-competition-administration/correspondence/:id -d '{}'
```
### `/deadlines`
```bash
curl -s "${H[@]}" $B/match-officials-competition-administration/deadlines
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/match-officials-competition-administration/deadlines -d '{"title": "demo title", "dueOn": "2026-12-12"}'
curl -s "${H[@]}" $B/match-officials-competition-administration/deadlines/:id
curl -s "${H[@]}" -X PATCH $B/match-officials-competition-administration/deadlines/:id -d '{}'
```
### `/disciplinary-notices`
```bash
curl -s "${H[@]}" $B/match-officials-competition-administration/disciplinary-notices
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/match-officials-competition-administration/disciplinary-notices -d '{"playerId": "22222222-2222-4222-8222-222222222201", "noticeRef": "demo noticeRef"}'
curl -s "${H[@]}" $B/match-officials-competition-administration/disciplinary-notices/:id
curl -s "${H[@]}" -X PATCH $B/match-officials-competition-administration/disciplinary-notices/:id -d '{}'
```
### `/eligibility-checks`
```bash
curl -s "${H[@]}" $B/match-officials-competition-administration/eligibility-checks
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/match-officials-competition-administration/eligibility-checks -d '{"fixtureId": "22222222-2222-4222-8222-222222222201", "playerId": "22222222-2222-4222-8222-222222222201"}'
curl -s "${H[@]}" $B/match-officials-competition-administration/eligibility-checks/:id
curl -s "${H[@]}" -X PATCH $B/match-officials-competition-administration/eligibility-checks/:id -d '{}'
```
### `/match-documents`
```bash
curl -s "${H[@]}" $B/match-officials-competition-administration/match-documents
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/match-officials-competition-administration/match-documents -d '{"docType": "demo docType"}'
curl -s "${H[@]}" $B/match-officials-competition-administration/match-documents/:id
curl -s "${H[@]}" -X PATCH $B/match-officials-competition-administration/match-documents/:id -d '{}'
```
### `/match-officials`
```bash
curl -s "${H[@]}" $B/match-officials-competition-administration/match-officials
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/match-officials-competition-administration/match-officials -d '{"fixtureId": "22222222-2222-4222-8222-222222222201", "officialName": "demo officialName", "role": "demo role"}'
curl -s "${H[@]}" $B/match-officials-competition-administration/match-officials/:id
curl -s "${H[@]}" -X PATCH $B/match-officials-competition-administration/match-officials/:id -d '{}'
```

## matchday-operations-incident-centre

### `/checklist-items`
```bash
curl -s "${H[@]}" $B/matchday-operations-incident-centre/checklist-items
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/matchday-operations-incident-centre/checklist-items -d '{"title": "demo title"}'
curl -s "${H[@]}" $B/matchday-operations-incident-centre/checklist-items/:id
curl -s "${H[@]}" -X PATCH $B/matchday-operations-incident-centre/checklist-items/:id -d '{}'
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/matchday-operations-incident-centre/checklist-items/:id/complete
```
### `/emergency-procedures`
```bash
curl -s "${H[@]}" $B/matchday-operations-incident-centre/emergency-procedures
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/matchday-operations-incident-centre/emergency-procedures -d '{"title": "demo title"}'
curl -s "${H[@]}" $B/matchday-operations-incident-centre/emergency-procedures/:id
curl -s "${H[@]}" -X PATCH $B/matchday-operations-incident-centre/emergency-procedures/:id -d '{}'
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/matchday-operations-incident-centre/emergency-procedures/:id/approve
```
### `/incidents`
```bash
curl -s "${H[@]}" $B/matchday-operations-incident-centre/incidents
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/matchday-operations-incident-centre/incidents -d '{"title": "demo title"}'
curl -s "${H[@]}" $B/matchday-operations-incident-centre/incidents/:id
curl -s "${H[@]}" -X PATCH $B/matchday-operations-incident-centre/incidents/:id -d '{}'
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/matchday-operations-incident-centre/incidents/:id/resolve
```
### `/matchday-plans`
```bash
curl -s "${H[@]}" $B/matchday-operations-incident-centre/matchday-plans
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/matchday-operations-incident-centre/matchday-plans -d '{"title": "demo title"}'
curl -s "${H[@]}" $B/matchday-operations-incident-centre/matchday-plans/:id
curl -s "${H[@]}" -X PATCH $B/matchday-operations-incident-centre/matchday-plans/:id -d '{}'
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/matchday-operations-incident-centre/matchday-plans/:id/approve
```

## media-communications-management

### `/accreditations`
```bash
curl -s "${H[@]}" $B/media-communications-management/accreditations
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/media-communications-management/accreditations -d '{"title": "demo title"}'
curl -s "${H[@]}" $B/media-communications-management/accreditations/:id
curl -s "${H[@]}" -X PATCH $B/media-communications-management/accreditations/:id -d '{}'
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/media-communications-management/accreditations/:id/approve
```
### `/media-requests`
```bash
curl -s "${H[@]}" $B/media-communications-management/media-requests
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/media-communications-management/media-requests -d '{"title": "demo title"}'
curl -s "${H[@]}" $B/media-communications-management/media-requests/:id
curl -s "${H[@]}" -X PATCH $B/media-communications-management/media-requests/:id -d '{}'
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/media-communications-management/media-requests/:id/approve
```
### `/press-conferences`
```bash
curl -s "${H[@]}" $B/media-communications-management/press-conferences
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/media-communications-management/press-conferences -d '{"title": "demo title"}'
curl -s "${H[@]}" $B/media-communications-management/press-conferences/:id
curl -s "${H[@]}" -X PATCH $B/media-communications-management/press-conferences/:id -d '{}'
```
### `/statements`
```bash
curl -s "${H[@]}" $B/media-communications-management/statements
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/media-communications-management/statements -d '{"title": "demo title"}'
curl -s "${H[@]}" $B/media-communications-management/statements/:id
curl -s "${H[@]}" -X PATCH $B/media-communications-management/statements/:id -d '{}'
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/media-communications-management/statements/:id/approve
```

## media-marketing-club-communications

### `/approvals`
```bash
curl -s "${H[@]}" $B/media-marketing-club-communications/approvals
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/media-marketing-club-communications/approvals -d '{"title": "demo title"}'
curl -s "${H[@]}" $B/media-marketing-club-communications/approvals/:id
curl -s "${H[@]}" -X PATCH $B/media-marketing-club-communications/approvals/:id -d '{}'
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/media-marketing-club-communications/approvals/:id/approve
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/media-marketing-club-communications/approvals/:id/reject
```
### `/calendar-entries`
```bash
curl -s "${H[@]}" $B/media-marketing-club-communications/calendar-entries
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/media-marketing-club-communications/calendar-entries -d '{"title": "demo title"}'
curl -s "${H[@]}" $B/media-marketing-club-communications/calendar-entries/:id
curl -s "${H[@]}" -X PATCH $B/media-marketing-club-communications/calendar-entries/:id -d '{}'
```
### `/campaigns`
```bash
curl -s "${H[@]}" $B/media-marketing-club-communications/campaigns
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/media-marketing-club-communications/campaigns -d '{"title": "demo title"}'
curl -s "${H[@]}" $B/media-marketing-club-communications/campaigns/:id
curl -s "${H[@]}" -X PATCH $B/media-marketing-club-communications/campaigns/:id -d '{}'
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/media-marketing-club-communications/campaigns/:id/approve
```
### `/content-items`
```bash
curl -s "${H[@]}" $B/media-marketing-club-communications/content-items
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/media-marketing-club-communications/content-items -d '{"title": "demo title"}'
curl -s "${H[@]}" $B/media-marketing-club-communications/content-items/:id
curl -s "${H[@]}" -X PATCH $B/media-marketing-club-communications/content-items/:id -d '{}'
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/media-marketing-club-communications/content-items/:id/approve
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/media-marketing-club-communications/content-items/:id/publish
```
### `/crisis-cases`
```bash
curl -s "${H[@]}" $B/media-marketing-club-communications/crisis-cases
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/media-marketing-club-communications/crisis-cases -d '{"title": "demo title"}'
curl -s "${H[@]}" $B/media-marketing-club-communications/crisis-cases/:id
curl -s "${H[@]}" -X PATCH $B/media-marketing-club-communications/crisis-cases/:id -d '{}'
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/media-marketing-club-communications/crisis-cases/:id/resolve
```
### `/interviews`
```bash
curl -s "${H[@]}" $B/media-marketing-club-communications/interviews
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/media-marketing-club-communications/interviews -d '{"title": "demo title"}'
curl -s "${H[@]}" $B/media-marketing-club-communications/interviews/:id
curl -s "${H[@]}" -X PATCH $B/media-marketing-club-communications/interviews/:id -d '{}'
```
### `/performance-reports`
```bash
curl -s "${H[@]}" $B/media-marketing-club-communications/performance-reports
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/media-marketing-club-communications/performance-reports -d '{"title": "demo title"}'
curl -s "${H[@]}" $B/media-marketing-club-communications/performance-reports/:id
curl -s "${H[@]}" -X PATCH $B/media-marketing-club-communications/performance-reports/:id -d '{}'
```
### `/production-requests`
```bash
curl -s "${H[@]}" $B/media-marketing-club-communications/production-requests
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/media-marketing-club-communications/production-requests -d '{"title": "demo title"}'
curl -s "${H[@]}" $B/media-marketing-club-communications/production-requests/:id
curl -s "${H[@]}" -X PATCH $B/media-marketing-club-communications/production-requests/:id -d '{}'
```

## medical-performance-coordination

### `/appointments`
```bash
curl -s "${H[@]}" $B/medical-performance-coordination/appointments
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/medical-performance-coordination/appointments -d '{"playerId": "22222222-2222-4222-8222-222222222201", "appointmentType": "demo appointmentType", "scheduledAt": "2026-12-12T15:00:00Z"}'
curl -s "${H[@]}" $B/medical-performance-coordination/appointments/:id
curl -s "${H[@]}" -X PATCH $B/medical-performance-coordination/appointments/:id -d '{}'
```
### `/availability-feed`
```bash
curl -s "${H[@]}" $B/medical-performance-coordination/availability-feed
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/medical-performance-coordination/availability-feed -d '{"playerId": "22222222-2222-4222-8222-222222222201", "availabilityStatus": "demo availabilityStatus"}'
curl -s "${H[@]}" $B/medical-performance-coordination/availability-feed/:id
curl -s "${H[@]}" -X PATCH $B/medical-performance-coordination/availability-feed/:id -d '{}'
```
### `/clearance-requests`
```bash
curl -s "${H[@]}" $B/medical-performance-coordination/clearance-requests
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/medical-performance-coordination/clearance-requests -d '{"subjectId": "22222222-2222-4222-8222-222222222201", "requestType": "demo requestType"}'
curl -s "${H[@]}" $B/medical-performance-coordination/clearance-requests/:id
curl -s "${H[@]}" -X PATCH $B/medical-performance-coordination/clearance-requests/:id -d '{}'
curl -s "${H[@]}" -X POST $B/medical-performance-coordination/clearance-requests/:id/approve
curl -s "${H[@]}" -X POST $B/medical-performance-coordination/clearance-requests/:id/reject
```
### `/coordination-tasks`
```bash
curl -s "${H[@]}" $B/medical-performance-coordination/coordination-tasks
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/medical-performance-coordination/coordination-tasks -d '{"title": "demo title"}'
curl -s "${H[@]}" $B/medical-performance-coordination/coordination-tasks/:id
curl -s "${H[@]}" -X PATCH $B/medical-performance-coordination/coordination-tasks/:id -d '{}'
```
### `/matchday-cover`
```bash
curl -s "${H[@]}" $B/medical-performance-coordination/matchday-cover
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/medical-performance-coordination/matchday-cover -d '{"fixtureId": "22222222-2222-4222-8222-222222222201", "coverageType": "demo coverageType"}'
curl -s "${H[@]}" $B/medical-performance-coordination/matchday-cover/:id
curl -s "${H[@]}" -X PATCH $B/medical-performance-coordination/matchday-cover/:id -d '{}'
```
### `/screening-schedules`
```bash
curl -s "${H[@]}" $B/medical-performance-coordination/screening-schedules
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/medical-performance-coordination/screening-schedules -d '{"title": "demo title", "scheduledOn": "2026-12-12"}'
curl -s "${H[@]}" $B/medical-performance-coordination/screening-schedules/:id
curl -s "${H[@]}" -X PATCH $B/medical-performance-coordination/screening-schedules/:id -d '{}'
```
### `/staff-rosters`
```bash
curl -s "${H[@]}" $B/medical-performance-coordination/staff-rosters
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/medical-performance-coordination/staff-rosters -d '{"staffId": "22222222-2222-4222-8222-222222222201", "shiftDate": "2026-12-12"}'
curl -s "${H[@]}" $B/medical-performance-coordination/staff-rosters/:id
curl -s "${H[@]}" -X PATCH $B/medical-performance-coordination/staff-rosters/:id -d '{}'
```
### `/supplies`
```bash
curl -s "${H[@]}" $B/medical-performance-coordination/supplies
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/medical-performance-coordination/supplies -d '{"item": "demo item"}'
curl -s "${H[@]}" $B/medical-performance-coordination/supplies/:id
curl -s "${H[@]}" -X PATCH $B/medical-performance-coordination/supplies/:id -d '{}'
```
### `/system-links`
```bash
curl -s "${H[@]}" $B/medical-performance-coordination/system-links
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/medical-performance-coordination/system-links -d '{"externalSystem": "demo externalSystem", "externalRef": "demo externalRef"}'
curl -s "${H[@]}" $B/medical-performance-coordination/system-links/:id
curl -s "${H[@]}" -X PATCH $B/medical-performance-coordination/system-links/:id -d '{}'
```
### `/treatment-rooms`
```bash
curl -s "${H[@]}" $B/medical-performance-coordination/treatment-rooms
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/medical-performance-coordination/treatment-rooms -d '{"room": "demo room", "startsAt": "2026-12-12T15:00:00Z", "endsAt": "2026-12-12T15:00:00Z"}'
curl -s "${H[@]}" $B/medical-performance-coordination/treatment-rooms/:id
curl -s "${H[@]}" -X PATCH $B/medical-performance-coordination/treatment-rooms/:id -d '{}'
```

## nutrition-catering-management

### `/catering-orders`
```bash
curl -s "${H[@]}" $B/nutrition-catering-management/catering-orders
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/nutrition-catering-management/catering-orders -d '{}'
curl -s "${H[@]}" $B/nutrition-catering-management/catering-orders/:id
curl -s "${H[@]}" -X PATCH $B/nutrition-catering-management/catering-orders/:id -d '{}'
```
### `/dietary-requirements`
```bash
curl -s "${H[@]}" $B/nutrition-catering-management/dietary-requirements
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/nutrition-catering-management/dietary-requirements -d '{"personId": "22222222-2222-4222-8222-222222222201", "requirementType": "demo requirementType"}'
curl -s "${H[@]}" $B/nutrition-catering-management/dietary-requirements/:id
curl -s "${H[@]}" -X PATCH $B/nutrition-catering-management/dietary-requirements/:id -d '{}'
```
### `/feedback`
```bash
curl -s "${H[@]}" $B/nutrition-catering-management/feedback
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/nutrition-catering-management/feedback -d '{}'
curl -s "${H[@]}" $B/nutrition-catering-management/feedback/:id
curl -s "${H[@]}" -X PATCH $B/nutrition-catering-management/feedback/:id -d '{}'
```
### `/matchday-catering`
```bash
curl -s "${H[@]}" $B/nutrition-catering-management/matchday-catering
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/nutrition-catering-management/matchday-catering -d '{"fixtureId": "22222222-2222-4222-8222-222222222201", "mealType": "demo mealType"}'
curl -s "${H[@]}" $B/nutrition-catering-management/matchday-catering/:id
curl -s "${H[@]}" -X PATCH $B/nutrition-catering-management/matchday-catering/:id -d '{}'
```
### `/meal-plans`
```bash
curl -s "${H[@]}" $B/nutrition-catering-management/meal-plans
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/nutrition-catering-management/meal-plans -d '{"title": "demo title", "planDate": "2026-12-12", "mealType": "demo mealType"}'
curl -s "${H[@]}" $B/nutrition-catering-management/meal-plans/:id
curl -s "${H[@]}" -X PATCH $B/nutrition-catering-management/meal-plans/:id -d '{}'
```
### `/menus`
```bash
curl -s "${H[@]}" $B/nutrition-catering-management/menus
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/nutrition-catering-management/menus -d '{"name": "demo name"}'
curl -s "${H[@]}" $B/nutrition-catering-management/menus/:id
curl -s "${H[@]}" -X PATCH $B/nutrition-catering-management/menus/:id -d '{}'
curl -s "${H[@]}" -X POST $B/nutrition-catering-management/menus/:id/approve
curl -s "${H[@]}" -X POST $B/nutrition-catering-management/menus/:id/reject
```
### `/stock-items`
```bash
curl -s "${H[@]}" $B/nutrition-catering-management/stock-items
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/nutrition-catering-management/stock-items -d '{"name": "demo name"}'
curl -s "${H[@]}" $B/nutrition-catering-management/stock-items/:id
curl -s "${H[@]}" -X PATCH $B/nutrition-catering-management/stock-items/:id -d '{}'
```
### `/supplement-approvals`
```bash
curl -s "${H[@]}" $B/nutrition-catering-management/supplement-approvals
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/nutrition-catering-management/supplement-approvals -d '{"playerId": "22222222-2222-4222-8222-222222222201", "product": "demo product"}'
curl -s "${H[@]}" $B/nutrition-catering-management/supplement-approvals/:id
curl -s "${H[@]}" -X PATCH $B/nutrition-catering-management/supplement-approvals/:id -d '{}'
curl -s "${H[@]}" -X POST $B/nutrition-catering-management/supplement-approvals/:id/approve
curl -s "${H[@]}" -X POST $B/nutrition-catering-management/supplement-approvals/:id/reject
```

## player-discipline-fines-behaviour-management

### `/appeals`
```bash
curl -s "${H[@]}" $B/player-discipline-fines-behaviour-management/appeals
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/player-discipline-fines-behaviour-management/appeals -d '{"sanctionId": "22222222-2222-4222-8222-222222222201", "grounds": "demo grounds"}'
curl -s "${H[@]}" $B/player-discipline-fines-behaviour-management/appeals/:id
curl -s "${H[@]}" -X PATCH $B/player-discipline-fines-behaviour-management/appeals/:id -d '{}'
curl -s "${H[@]}" -X POST $B/player-discipline-fines-behaviour-management/appeals/:id/approve
curl -s "${H[@]}" -X POST $B/player-discipline-fines-behaviour-management/appeals/:id/reject
```
### `/categories`
```bash
curl -s "${H[@]}" $B/player-discipline-fines-behaviour-management/categories
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/player-discipline-fines-behaviour-management/categories -d '{"name": "demo name", "categoryGroup": "demo categoryGroup"}'
curl -s "${H[@]}" $B/player-discipline-fines-behaviour-management/categories/:id
curl -s "${H[@]}" -X PATCH $B/player-discipline-fines-behaviour-management/categories/:id -d '{}'
```
### `/exemptions`
```bash
curl -s "${H[@]}" $B/player-discipline-fines-behaviour-management/exemptions
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/player-discipline-fines-behaviour-management/exemptions -d '{"reason": "demo reason"}'
curl -s "${H[@]}" $B/player-discipline-fines-behaviour-management/exemptions/:id
curl -s "${H[@]}" -X PATCH $B/player-discipline-fines-behaviour-management/exemptions/:id -d '{}'
curl -s "${H[@]}" -X POST $B/player-discipline-fines-behaviour-management/exemptions/:id/approve
curl -s "${H[@]}" -X POST $B/player-discipline-fines-behaviour-management/exemptions/:id/reject
```
### `/fine-fund-entries`
```bash
curl -s "${H[@]}" $B/player-discipline-fines-behaviour-management/fine-fund-entries
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/player-discipline-fines-behaviour-management/fine-fund-entries -d '{"entryType": "demo entryType", "amount": 1}'
curl -s "${H[@]}" $B/player-discipline-fines-behaviour-management/fine-fund-entries/:id
curl -s "${H[@]}" -X PATCH $B/player-discipline-fines-behaviour-management/fine-fund-entries/:id -d '{}'
```
### `/incidents`
```bash
curl -s "${H[@]}" $B/player-discipline-fines-behaviour-management/incidents
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/player-discipline-fines-behaviour-management/incidents -d '{"playerId": "22222222-2222-4222-8222-222222222201", "categoryId": "22222222-2222-4222-8222-222222222201", "occurredOn": "2026-12-12"}'
curl -s "${H[@]}" $B/player-discipline-fines-behaviour-management/incidents/:id
curl -s "${H[@]}" -X PATCH $B/player-discipline-fines-behaviour-management/incidents/:id -d '{}'
```
### `/policies`
```bash
curl -s "${H[@]}" $B/player-discipline-fines-behaviour-management/policies
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/player-discipline-fines-behaviour-management/policies -d '{"title": "demo title", "version": "demo version"}'
curl -s "${H[@]}" $B/player-discipline-fines-behaviour-management/policies/:id
curl -s "${H[@]}" -X PATCH $B/player-discipline-fines-behaviour-management/policies/:id -d '{}'
curl -s "${H[@]}" -X POST $B/player-discipline-fines-behaviour-management/policies/:id/approve
curl -s "${H[@]}" -X POST $B/player-discipline-fines-behaviour-management/policies/:id/reject
```
### `/reports`
```bash
curl -s "${H[@]}" $B/player-discipline-fines-behaviour-management/reports
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/player-discipline-fines-behaviour-management/reports -d '{"title": "demo title"}'
curl -s "${H[@]}" $B/player-discipline-fines-behaviour-management/reports/:id
curl -s "${H[@]}" -X PATCH $B/player-discipline-fines-behaviour-management/reports/:id -d '{}'
```
### `/sanction-notifications`
```bash
curl -s "${H[@]}" $B/player-discipline-fines-behaviour-management/sanction-notifications
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/player-discipline-fines-behaviour-management/sanction-notifications -d '{"sanctionId": "22222222-2222-4222-8222-222222222201"}'
curl -s "${H[@]}" $B/player-discipline-fines-behaviour-management/sanction-notifications/:id
curl -s "${H[@]}" -X PATCH $B/player-discipline-fines-behaviour-management/sanction-notifications/:id -d '{}'
```
### `/sanctions`
```bash
curl -s "${H[@]}" $B/player-discipline-fines-behaviour-management/sanctions
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/player-discipline-fines-behaviour-management/sanctions -d '{"incidentId": "22222222-2222-4222-8222-222222222201", "sanctionType": "demo sanctionType"}'
curl -s "${H[@]}" $B/player-discipline-fines-behaviour-management/sanctions/:id
curl -s "${H[@]}" -X PATCH $B/player-discipline-fines-behaviour-management/sanctions/:id -d '{}'
curl -s "${H[@]}" -X POST $B/player-discipline-fines-behaviour-management/sanctions/:id/approve
curl -s "${H[@]}" -X POST $B/player-discipline-fines-behaviour-management/sanctions/:id/reject
```

## player-performance-sports-science

### `/fitness-results`
```bash
curl -s "${H[@]}" $B/player-performance-sports-science/fitness-results
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/player-performance-sports-science/fitness-results -d '{"testId": "22222222-2222-4222-8222-222222222201", "playerId": "22222222-2222-4222-8222-222222222201"}'
curl -s "${H[@]}" $B/player-performance-sports-science/fitness-results/:id
curl -s "${H[@]}" -X PATCH $B/player-performance-sports-science/fitness-results/:id -d '{}'
```
### `/fitness-tests`
```bash
curl -s "${H[@]}" $B/player-performance-sports-science/fitness-tests
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/player-performance-sports-science/fitness-tests -d '{"testName": "demo testName"}'
curl -s "${H[@]}" $B/player-performance-sports-science/fitness-tests/:id
curl -s "${H[@]}" -X PATCH $B/player-performance-sports-science/fitness-tests/:id -d '{}'
```
### `/gps-imports`
```bash
curl -s "${H[@]}" $B/player-performance-sports-science/gps-imports
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/player-performance-sports-science/gps-imports -d '{"source": "demo source"}'
curl -s "${H[@]}" $B/player-performance-sports-science/gps-imports/:id
curl -s "${H[@]}" -X PATCH $B/player-performance-sports-science/gps-imports/:id -d '{}'
```
### `/match-summaries`
```bash
curl -s "${H[@]}" $B/player-performance-sports-science/match-summaries
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/player-performance-sports-science/match-summaries -d '{"fixtureId": "22222222-2222-4222-8222-222222222201", "playerId": "22222222-2222-4222-8222-222222222201"}'
curl -s "${H[@]}" $B/player-performance-sports-science/match-summaries/:id
curl -s "${H[@]}" -X PATCH $B/player-performance-sports-science/match-summaries/:id -d '{}'
```
### `/objectives`
```bash
curl -s "${H[@]}" $B/player-performance-sports-science/objectives
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/player-performance-sports-science/objectives -d '{"playerId": "22222222-2222-4222-8222-222222222201", "title": "demo title"}'
curl -s "${H[@]}" $B/player-performance-sports-science/objectives/:id
curl -s "${H[@]}" -X PATCH $B/player-performance-sports-science/objectives/:id -d '{}'
```
### `/programmes`
```bash
curl -s "${H[@]}" $B/player-performance-sports-science/programmes
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/player-performance-sports-science/programmes -d '{"title": "demo title"}'
curl -s "${H[@]}" $B/player-performance-sports-science/programmes/:id
curl -s "${H[@]}" -X PATCH $B/player-performance-sports-science/programmes/:id -d '{}'
```
### `/recovery-activities`
```bash
curl -s "${H[@]}" $B/player-performance-sports-science/recovery-activities
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/player-performance-sports-science/recovery-activities -d '{"playerId": "22222222-2222-4222-8222-222222222201", "activity": "demo activity"}'
curl -s "${H[@]}" $B/player-performance-sports-science/recovery-activities/:id
curl -s "${H[@]}" -X PATCH $B/player-performance-sports-science/recovery-activities/:id -d '{}'
```
### `/review-meetings`
```bash
curl -s "${H[@]}" $B/player-performance-sports-science/review-meetings
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/player-performance-sports-science/review-meetings -d '{"meetingOn": "2026-12-12"}'
curl -s "${H[@]}" $B/player-performance-sports-science/review-meetings/:id
curl -s "${H[@]}" -X PATCH $B/player-performance-sports-science/review-meetings/:id -d '{}'
```
### `/training-loads`
```bash
curl -s "${H[@]}" $B/player-performance-sports-science/training-loads
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/player-performance-sports-science/training-loads -d '{"playerId": "22222222-2222-4222-8222-222222222201", "loadDate": "2026-12-12"}'
curl -s "${H[@]}" $B/player-performance-sports-science/training-loads/:id
curl -s "${H[@]}" -X PATCH $B/player-performance-sports-science/training-loads/:id -d '{}'
```
### `/workload-alerts`
```bash
curl -s "${H[@]}" $B/player-performance-sports-science/workload-alerts
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/player-performance-sports-science/workload-alerts -d '{"playerId": "22222222-2222-4222-8222-222222222201", "alertType": "demo alertType"}'
curl -s "${H[@]}" $B/player-performance-sports-science/workload-alerts/:id
curl -s "${H[@]}" -X PATCH $B/player-performance-sports-science/workload-alerts/:id -d '{}'
```

## player-pr-personal-branding-reputation

### `/asset-library`
```bash
curl -s "${H[@]}" $B/player-pr-personal-branding-reputation/asset-library
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/player-pr-personal-branding-reputation/asset-library -d '{"assetType": "demo assetType"}'
curl -s "${H[@]}" $B/player-pr-personal-branding-reputation/asset-library/:id
curl -s "${H[@]}" -X PATCH $B/player-pr-personal-branding-reputation/asset-library/:id -d '{}'
```
### `/brand-partnerships`
```bash
curl -s "${H[@]}" $B/player-pr-personal-branding-reputation/brand-partnerships
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/player-pr-personal-branding-reputation/brand-partnerships -d '{"playerId": "22222222-2222-4222-8222-222222222201", "partner": "demo partner"}'
curl -s "${H[@]}" $B/player-pr-personal-branding-reputation/brand-partnerships/:id
curl -s "${H[@]}" -X PATCH $B/player-pr-personal-branding-reputation/brand-partnerships/:id -d '{}'
```
### `/brand-profiles`
```bash
curl -s "${H[@]}" $B/player-pr-personal-branding-reputation/brand-profiles
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/player-pr-personal-branding-reputation/brand-profiles -d '{"playerId": "22222222-2222-4222-8222-222222222201"}'
curl -s "${H[@]}" $B/player-pr-personal-branding-reputation/brand-profiles/:id
curl -s "${H[@]}" -X PATCH $B/player-pr-personal-branding-reputation/brand-profiles/:id -d '{}'
```
### `/briefings`
```bash
curl -s "${H[@]}" $B/player-pr-personal-branding-reputation/briefings
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/player-pr-personal-branding-reputation/briefings -d '{"appearanceId": "22222222-2222-4222-8222-222222222201"}'
curl -s "${H[@]}" $B/player-pr-personal-branding-reputation/briefings/:id
curl -s "${H[@]}" -X PATCH $B/player-pr-personal-branding-reputation/briefings/:id -d '{}'
```
### `/content-calendar`
```bash
curl -s "${H[@]}" $B/player-pr-personal-branding-reputation/content-calendar
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/player-pr-personal-branding-reputation/content-calendar -d '{"title": "demo title", "platform": "demo platform"}'
curl -s "${H[@]}" $B/player-pr-personal-branding-reputation/content-calendar/:id
curl -s "${H[@]}" -X PATCH $B/player-pr-personal-branding-reputation/content-calendar/:id -d '{}'
curl -s "${H[@]}" -X POST $B/player-pr-personal-branding-reputation/content-calendar/:id/approve
curl -s "${H[@]}" -X POST $B/player-pr-personal-branding-reputation/content-calendar/:id/reject
```
### `/image-rights-consents`
```bash
curl -s "${H[@]}" $B/player-pr-personal-branding-reputation/image-rights-consents
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/player-pr-personal-branding-reputation/image-rights-consents -d '{"playerId": "22222222-2222-4222-8222-222222222201", "scope": "demo scope"}'
curl -s "${H[@]}" $B/player-pr-personal-branding-reputation/image-rights-consents/:id
curl -s "${H[@]}" -X PATCH $B/player-pr-personal-branding-reputation/image-rights-consents/:id -d '{}'
```
### `/media-appearances`
```bash
curl -s "${H[@]}" $B/player-pr-personal-branding-reputation/media-appearances
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/player-pr-personal-branding-reputation/media-appearances -d '{"playerId": "22222222-2222-4222-8222-222222222201", "title": "demo title"}'
curl -s "${H[@]}" $B/player-pr-personal-branding-reputation/media-appearances/:id
curl -s "${H[@]}" -X PATCH $B/player-pr-personal-branding-reputation/media-appearances/:id -d '{}'
```
### `/media-requests`
```bash
curl -s "${H[@]}" $B/player-pr-personal-branding-reputation/media-requests
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/player-pr-personal-branding-reputation/media-requests -d '{"outlet": "demo outlet", "requestType": "demo requestType"}'
curl -s "${H[@]}" $B/player-pr-personal-branding-reputation/media-requests/:id
curl -s "${H[@]}" -X PATCH $B/player-pr-personal-branding-reputation/media-requests/:id -d '{}'
curl -s "${H[@]}" -X POST $B/player-pr-personal-branding-reputation/media-requests/:id/approve
curl -s "${H[@]}" -X POST $B/player-pr-personal-branding-reputation/media-requests/:id/reject
```
### `/media-training`
```bash
curl -s "${H[@]}" $B/player-pr-personal-branding-reputation/media-training
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/player-pr-personal-branding-reputation/media-training -d '{"sessionOn": "2026-12-12"}'
curl -s "${H[@]}" $B/player-pr-personal-branding-reputation/media-training/:id
curl -s "${H[@]}" -X PATCH $B/player-pr-personal-branding-reputation/media-training/:id -d '{}'
```
### `/reputation-incidents`
```bash
curl -s "${H[@]}" $B/player-pr-personal-branding-reputation/reputation-incidents
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/player-pr-personal-branding-reputation/reputation-incidents -d '{"title": "demo title"}'
curl -s "${H[@]}" $B/player-pr-personal-branding-reputation/reputation-incidents/:id
curl -s "${H[@]}" -X PATCH $B/player-pr-personal-branding-reputation/reputation-incidents/:id -d '{}'
```
### `/sponsor-obligations`
```bash
curl -s "${H[@]}" $B/player-pr-personal-branding-reputation/sponsor-obligations
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/player-pr-personal-branding-reputation/sponsor-obligations -d '{"playerId": "22222222-2222-4222-8222-222222222201", "sponsor": "demo sponsor"}'
curl -s "${H[@]}" $B/player-pr-personal-branding-reputation/sponsor-obligations/:id
curl -s "${H[@]}" -X PATCH $B/player-pr-personal-branding-reputation/sponsor-obligations/:id -d '{}'
```
### `/statements`
```bash
curl -s "${H[@]}" $B/player-pr-personal-branding-reputation/statements
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/player-pr-personal-branding-reputation/statements -d '{"title": "demo title"}'
curl -s "${H[@]}" $B/player-pr-personal-branding-reputation/statements/:id
curl -s "${H[@]}" -X PATCH $B/player-pr-personal-branding-reputation/statements/:id -d '{}'
curl -s "${H[@]}" -X POST $B/player-pr-personal-branding-reputation/statements/:id/approve
curl -s "${H[@]}" -X POST $B/player-pr-personal-branding-reputation/statements/:id/reject
```

## player-relations-management

### `/agent-communications`
```bash
curl -s "${H[@]}" $B/player-relations-management/agent-communications
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/player-relations-management/agent-communications -d '{"playerId": "22222222-2222-4222-8222-222222222201"}'
curl -s "${H[@]}" $B/player-relations-management/agent-communications/:id
curl -s "${H[@]}" -X PATCH $B/player-relations-management/agent-communications/:id -d '{}'
```
### `/concerns-requests`
```bash
curl -s "${H[@]}" $B/player-relations-management/concerns-requests
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/player-relations-management/concerns-requests -d '{"playerId": "22222222-2222-4222-8222-222222222201", "summary": "demo summary"}'
curl -s "${H[@]}" $B/player-relations-management/concerns-requests/:id
curl -s "${H[@]}" -X PATCH $B/player-relations-management/concerns-requests/:id -d '{}'
```
### `/contract-discussions`
```bash
curl -s "${H[@]}" $B/player-relations-management/contract-discussions
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/player-relations-management/contract-discussions -d '{"playerId": "22222222-2222-4222-8222-222222222201"}'
curl -s "${H[@]}" $B/player-relations-management/contract-discussions/:id
curl -s "${H[@]}" -X PATCH $B/player-relations-management/contract-discussions/:id -d '{}'
```
### `/development-objectives`
```bash
curl -s "${H[@]}" $B/player-relations-management/development-objectives
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/player-relations-management/development-objectives -d '{"playerId": "22222222-2222-4222-8222-222222222201", "objective": "demo objective"}'
curl -s "${H[@]}" $B/player-relations-management/development-objectives/:id
curl -s "${H[@]}" -X PATCH $B/player-relations-management/development-objectives/:id -d '{}'
```
### `/exit-interviews`
```bash
curl -s "${H[@]}" $B/player-relations-management/exit-interviews
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/player-relations-management/exit-interviews -d '{"playerId": "22222222-2222-4222-8222-222222222201"}'
curl -s "${H[@]}" $B/player-relations-management/exit-interviews/:id
curl -s "${H[@]}" -X PATCH $B/player-relations-management/exit-interviews/:id -d '{}'
```
### `/feedback-sessions`
```bash
curl -s "${H[@]}" $B/player-relations-management/feedback-sessions
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/player-relations-management/feedback-sessions -d '{"playerId": "22222222-2222-4222-8222-222222222201"}'
curl -s "${H[@]}" $B/player-relations-management/feedback-sessions/:id
curl -s "${H[@]}" -X PATCH $B/player-relations-management/feedback-sessions/:id -d '{}'
```
### `/grievances`
```bash
curl -s "${H[@]}" $B/player-relations-management/grievances
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/player-relations-management/grievances -d '{"playerId": "22222222-2222-4222-8222-222222222201", "summary": "demo summary"}'
curl -s "${H[@]}" $B/player-relations-management/grievances/:id
curl -s "${H[@]}" -X PATCH $B/player-relations-management/grievances/:id -d '{}'
```
### `/leadership-group`
```bash
curl -s "${H[@]}" $B/player-relations-management/leadership-group
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/player-relations-management/leadership-group -d '{"playerId": "22222222-2222-4222-8222-222222222201", "leadershipRole": "demo leadershipRole"}'
curl -s "${H[@]}" $B/player-relations-management/leadership-group/:id
curl -s "${H[@]}" -X PATCH $B/player-relations-management/leadership-group/:id -d '{}'
```
### `/meetings`
```bash
curl -s "${H[@]}" $B/player-relations-management/meetings
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/player-relations-management/meetings -d '{"playerId": "22222222-2222-4222-8222-222222222201", "meetingType": "demo meetingType", "scheduledAt": "2026-12-12T15:00:00Z"}'
curl -s "${H[@]}" $B/player-relations-management/meetings/:id
curl -s "${H[@]}" -X PATCH $B/player-relations-management/meetings/:id -d '{}'
```
### `/mentoring`
```bash
curl -s "${H[@]}" $B/player-relations-management/mentoring
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/player-relations-management/mentoring -d '{"mentorId": "22222222-2222-4222-8222-222222222201", "menteeId": "22222222-2222-4222-8222-222222222201"}'
curl -s "${H[@]}" $B/player-relations-management/mentoring/:id
curl -s "${H[@]}" -X PATCH $B/player-relations-management/mentoring/:id -d '{}'
```
### `/recognitions`
```bash
curl -s "${H[@]}" $B/player-relations-management/recognitions
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/player-relations-management/recognitions -d '{"playerId": "22222222-2222-4222-8222-222222222201", "title": "demo title"}'
curl -s "${H[@]}" $B/player-relations-management/recognitions/:id
curl -s "${H[@]}" -X PATCH $B/player-relations-management/recognitions/:id -d '{}'
```
### `/survey-responses`
```bash
curl -s "${H[@]}" $B/player-relations-management/survey-responses
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/player-relations-management/survey-responses -d '{"surveyId": "22222222-2222-4222-8222-222222222201"}'
curl -s "${H[@]}" $B/player-relations-management/survey-responses/:id
curl -s "${H[@]}" -X PATCH $B/player-relations-management/survey-responses/:id -d '{}'
```
### `/surveys`
```bash
curl -s "${H[@]}" $B/player-relations-management/surveys
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/player-relations-management/surveys -d '{"title": "demo title"}'
curl -s "${H[@]}" $B/player-relations-management/surveys/:id
curl -s "${H[@]}" -X PATCH $B/player-relations-management/surveys/:id -d '{}'
```

## player-welfare-personal-support

### `/career-development`
```bash
curl -s "${H[@]}" $B/player-welfare-personal-support/career-development
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/player-welfare-personal-support/career-development -d '{"playerId": "22222222-2222-4222-8222-222222222201"}'
curl -s "${H[@]}" $B/player-welfare-personal-support/career-development/:id
curl -s "${H[@]}" -X PATCH $B/player-welfare-personal-support/career-development/:id -d '{}'
```
### `/check-ins`
```bash
curl -s "${H[@]}" $B/player-welfare-personal-support/check-ins
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/player-welfare-personal-support/check-ins -d '{"playerId": "22222222-2222-4222-8222-222222222201", "scheduledAt": "2026-12-12T15:00:00Z"}'
curl -s "${H[@]}" $B/player-welfare-personal-support/check-ins/:id
curl -s "${H[@]}" -X PATCH $B/player-welfare-personal-support/check-ins/:id -d '{}'
```
### `/counselling-appointments`
```bash
curl -s "${H[@]}" $B/player-welfare-personal-support/counselling-appointments
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/player-welfare-personal-support/counselling-appointments -d '{"playerId": "22222222-2222-4222-8222-222222222201", "scheduledAt": "2026-12-12T15:00:00Z"}'
curl -s "${H[@]}" $B/player-welfare-personal-support/counselling-appointments/:id
curl -s "${H[@]}" -X PATCH $B/player-welfare-personal-support/counselling-appointments/:id -d '{}'
```
### `/family-support`
```bash
curl -s "${H[@]}" $B/player-welfare-personal-support/family-support
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/player-welfare-personal-support/family-support -d '{"playerId": "22222222-2222-4222-8222-222222222201", "supportType": "demo supportType"}'
curl -s "${H[@]}" $B/player-welfare-personal-support/family-support/:id
curl -s "${H[@]}" -X PATCH $B/player-welfare-personal-support/family-support/:id -d '{}'
```
### `/financial-education`
```bash
curl -s "${H[@]}" $B/player-welfare-personal-support/financial-education
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/player-welfare-personal-support/financial-education -d '{"title": "demo title"}'
curl -s "${H[@]}" $B/player-welfare-personal-support/financial-education/:id
curl -s "${H[@]}" -X PATCH $B/player-welfare-personal-support/financial-education/:id -d '{}'
```
### `/grievances`
```bash
curl -s "${H[@]}" $B/player-welfare-personal-support/grievances
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/player-welfare-personal-support/grievances -d '{"playerId": "22222222-2222-4222-8222-222222222201", "summary": "demo summary"}'
curl -s "${H[@]}" $B/player-welfare-personal-support/grievances/:id
curl -s "${H[@]}" -X PATCH $B/player-welfare-personal-support/grievances/:id -d '{}'
```
### `/language-support`
```bash
curl -s "${H[@]}" $B/player-welfare-personal-support/language-support
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/player-welfare-personal-support/language-support -d '{"playerId": "22222222-2222-4222-8222-222222222201", "language": "demo language"}'
curl -s "${H[@]}" $B/player-welfare-personal-support/language-support/:id
curl -s "${H[@]}" -X PATCH $B/player-welfare-personal-support/language-support/:id -d '{}'
```
### `/profiles`
```bash
curl -s "${H[@]}" $B/player-welfare-personal-support/profiles
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/player-welfare-personal-support/profiles -d '{"playerId": "22222222-2222-4222-8222-222222222201"}'
curl -s "${H[@]}" $B/player-welfare-personal-support/profiles/:id
curl -s "${H[@]}" -X PATCH $B/player-welfare-personal-support/profiles/:id -d '{}'
```
### `/relocation-assistance`
```bash
curl -s "${H[@]}" $B/player-welfare-personal-support/relocation-assistance
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/player-welfare-personal-support/relocation-assistance -d '{"playerId": "22222222-2222-4222-8222-222222222201"}'
curl -s "${H[@]}" $B/player-welfare-personal-support/relocation-assistance/:id
curl -s "${H[@]}" -X PATCH $B/player-welfare-personal-support/relocation-assistance/:id -d '{}'
```
### `/retirement-transition`
```bash
curl -s "${H[@]}" $B/player-welfare-personal-support/retirement-transition
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/player-welfare-personal-support/retirement-transition -d '{"playerId": "22222222-2222-4222-8222-222222222201"}'
curl -s "${H[@]}" $B/player-welfare-personal-support/retirement-transition/:id
curl -s "${H[@]}" -X PATCH $B/player-welfare-personal-support/retirement-transition/:id -d '{}'
```
### `/support-requests`
```bash
curl -s "${H[@]}" $B/player-welfare-personal-support/support-requests
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/player-welfare-personal-support/support-requests -d '{"playerId": "22222222-2222-4222-8222-222222222201", "requestType": "demo requestType"}'
curl -s "${H[@]}" $B/player-welfare-personal-support/support-requests/:id
curl -s "${H[@]}" -X PATCH $B/player-welfare-personal-support/support-requests/:id -d '{}'
```
### `/workload-concerns`
```bash
curl -s "${H[@]}" $B/player-welfare-personal-support/workload-concerns
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/player-welfare-personal-support/workload-concerns -d '{"playerId": "22222222-2222-4222-8222-222222222201", "summary": "demo summary"}'
curl -s "${H[@]}" $B/player-welfare-personal-support/workload-concerns/:id
curl -s "${H[@]}" -X PATCH $B/player-welfare-personal-support/workload-concerns/:id -d '{}'
```

## recruitment-scouting-talent-identification

### `/approvals`
```bash
curl -s "${H[@]}" $B/recruitment-scouting-talent-identification/approvals
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/recruitment-scouting-talent-identification/approvals -d '{"title": "demo title"}'
curl -s "${H[@]}" $B/recruitment-scouting-talent-identification/approvals/:id
curl -s "${H[@]}" -X PATCH $B/recruitment-scouting-talent-identification/approvals/:id -d '{}'
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/recruitment-scouting-talent-identification/approvals/:id/approve
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/recruitment-scouting-talent-identification/approvals/:id/reject
```
### `/due-diligence`
```bash
curl -s "${H[@]}" $B/recruitment-scouting-talent-identification/due-diligence
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/recruitment-scouting-talent-identification/due-diligence -d '{"title": "demo title"}'
curl -s "${H[@]}" $B/recruitment-scouting-talent-identification/due-diligence/:id
curl -s "${H[@]}" -X PATCH $B/recruitment-scouting-talent-identification/due-diligence/:id -d '{}'
```
### `/medical-requests`
```bash
curl -s "${H[@]}" $B/recruitment-scouting-talent-identification/medical-requests
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/recruitment-scouting-talent-identification/medical-requests -d '{"title": "demo title"}'
curl -s "${H[@]}" $B/recruitment-scouting-talent-identification/medical-requests/:id
curl -s "${H[@]}" -X PATCH $B/recruitment-scouting-talent-identification/medical-requests/:id -d '{}'
```
### `/meetings`
```bash
curl -s "${H[@]}" $B/recruitment-scouting-talent-identification/meetings
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/recruitment-scouting-talent-identification/meetings -d '{"title": "demo title"}'
curl -s "${H[@]}" $B/recruitment-scouting-talent-identification/meetings/:id
curl -s "${H[@]}" -X PATCH $B/recruitment-scouting-talent-identification/meetings/:id -d '{}'
```
### `/reports`
```bash
curl -s "${H[@]}" $B/recruitment-scouting-talent-identification/reports
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/recruitment-scouting-talent-identification/reports -d '{"title": "demo title"}'
curl -s "${H[@]}" $B/recruitment-scouting-talent-identification/reports/:id
curl -s "${H[@]}" -X PATCH $B/recruitment-scouting-talent-identification/reports/:id -d '{}'
```
### `/scouting-assignments`
```bash
curl -s "${H[@]}" $B/recruitment-scouting-talent-identification/scouting-assignments
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/recruitment-scouting-talent-identification/scouting-assignments -d '{"title": "demo title"}'
curl -s "${H[@]}" $B/recruitment-scouting-talent-identification/scouting-assignments/:id
curl -s "${H[@]}" -X PATCH $B/recruitment-scouting-talent-identification/scouting-assignments/:id -d '{}'
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/recruitment-scouting-talent-identification/scouting-assignments/:id/complete
```
### `/scouting-reports`
```bash
curl -s "${H[@]}" $B/recruitment-scouting-talent-identification/scouting-reports
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/recruitment-scouting-talent-identification/scouting-reports -d '{"title": "demo title"}'
curl -s "${H[@]}" $B/recruitment-scouting-talent-identification/scouting-reports/:id
curl -s "${H[@]}" -X PATCH $B/recruitment-scouting-talent-identification/scouting-reports/:id -d '{}'
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/recruitment-scouting-talent-identification/scouting-reports/:id/submit
```
### `/shortlists`
```bash
curl -s "${H[@]}" $B/recruitment-scouting-talent-identification/shortlists
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/recruitment-scouting-talent-identification/shortlists -d '{"title": "demo title"}'
curl -s "${H[@]}" $B/recruitment-scouting-talent-identification/shortlists/:id
curl -s "${H[@]}" -X PATCH $B/recruitment-scouting-talent-identification/shortlists/:id -d '{}'
```
### `/targets`
```bash
curl -s "${H[@]}" $B/recruitment-scouting-talent-identification/targets
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/recruitment-scouting-talent-identification/targets -d '{"title": "demo title"}'
curl -s "${H[@]}" $B/recruitment-scouting-talent-identification/targets/:id
curl -s "${H[@]}" -X PATCH $B/recruitment-scouting-talent-identification/targets/:id -d '{}'
```
### `/trials`
```bash
curl -s "${H[@]}" $B/recruitment-scouting-talent-identification/trials
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/recruitment-scouting-talent-identification/trials -d '{"title": "demo title"}'
curl -s "${H[@]}" $B/recruitment-scouting-talent-identification/trials/:id
curl -s "${H[@]}" -X PATCH $B/recruitment-scouting-talent-identification/trials/:id -d '{}'
```

## season-planning-long-term-strategy

### `/budget-plans`
```bash
curl -s "${H[@]}" $B/season-planning-long-term-strategy/budget-plans
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/season-planning-long-term-strategy/budget-plans -d '{"title": "demo title"}'
curl -s "${H[@]}" $B/season-planning-long-term-strategy/budget-plans/:id
curl -s "${H[@]}" -X PATCH $B/season-planning-long-term-strategy/budget-plans/:id -d '{}'
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/season-planning-long-term-strategy/budget-plans/:id/approve
```
### `/calendar-entries`
```bash
curl -s "${H[@]}" $B/season-planning-long-term-strategy/calendar-entries
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/season-planning-long-term-strategy/calendar-entries -d '{"title": "demo title"}'
curl -s "${H[@]}" $B/season-planning-long-term-strategy/calendar-entries/:id
curl -s "${H[@]}" -X PATCH $B/season-planning-long-term-strategy/calendar-entries/:id -d '{}'
```
### `/initiatives`
```bash
curl -s "${H[@]}" $B/season-planning-long-term-strategy/initiatives
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/season-planning-long-term-strategy/initiatives -d '{"title": "demo title"}'
curl -s "${H[@]}" $B/season-planning-long-term-strategy/initiatives/:id
curl -s "${H[@]}" -X PATCH $B/season-planning-long-term-strategy/initiatives/:id -d '{}'
```
### `/objectives`
```bash
curl -s "${H[@]}" $B/season-planning-long-term-strategy/objectives
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/season-planning-long-term-strategy/objectives -d '{"title": "demo title"}'
curl -s "${H[@]}" $B/season-planning-long-term-strategy/objectives/:id
curl -s "${H[@]}" -X PATCH $B/season-planning-long-term-strategy/objectives/:id -d '{}'
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/season-planning-long-term-strategy/objectives/:id/approve
```
### `/reviews`
```bash
curl -s "${H[@]}" $B/season-planning-long-term-strategy/reviews
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/season-planning-long-term-strategy/reviews -d '{"title": "demo title"}'
curl -s "${H[@]}" $B/season-planning-long-term-strategy/reviews/:id
curl -s "${H[@]}" -X PATCH $B/season-planning-long-term-strategy/reviews/:id -d '{}'
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/season-planning-long-term-strategy/reviews/:id/complete
```
### `/seasons`
```bash
curl -s "${H[@]}" $B/season-planning-long-term-strategy/seasons
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/season-planning-long-term-strategy/seasons -d '{"title": "demo title"}'
curl -s "${H[@]}" $B/season-planning-long-term-strategy/seasons/:id
curl -s "${H[@]}" -X PATCH $B/season-planning-long-term-strategy/seasons/:id -d '{}'
```
### `/squad-plans`
```bash
curl -s "${H[@]}" $B/season-planning-long-term-strategy/squad-plans
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/season-planning-long-term-strategy/squad-plans -d '{"title": "demo title"}'
curl -s "${H[@]}" $B/season-planning-long-term-strategy/squad-plans/:id
curl -s "${H[@]}" -X PATCH $B/season-planning-long-term-strategy/squad-plans/:id -d '{}'
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/season-planning-long-term-strategy/squad-plans/:id/approve
```

## security-safety-risk-management

### `/access-passes`
```bash
curl -s "${H[@]}" $B/security-safety-risk-management/access-passes
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/security-safety-risk-management/access-passes -d '{"title": "demo title"}'
curl -s "${H[@]}" $B/security-safety-risk-management/access-passes/:id
curl -s "${H[@]}" -X PATCH $B/security-safety-risk-management/access-passes/:id -d '{}'
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/security-safety-risk-management/access-passes/:id/approve
```
### `/incidents`
```bash
curl -s "${H[@]}" $B/security-safety-risk-management/incidents
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/security-safety-risk-management/incidents -d '{"title": "demo title"}'
curl -s "${H[@]}" $B/security-safety-risk-management/incidents/:id
curl -s "${H[@]}" -X PATCH $B/security-safety-risk-management/incidents/:id -d '{}'
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/security-safety-risk-management/incidents/:id/resolve
```
### `/inspections`
```bash
curl -s "${H[@]}" $B/security-safety-risk-management/inspections
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/security-safety-risk-management/inspections -d '{"title": "demo title"}'
curl -s "${H[@]}" $B/security-safety-risk-management/inspections/:id
curl -s "${H[@]}" -X PATCH $B/security-safety-risk-management/inspections/:id -d '{}'
```
### `/procedures`
```bash
curl -s "${H[@]}" $B/security-safety-risk-management/procedures
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/security-safety-risk-management/procedures -d '{"title": "demo title"}'
curl -s "${H[@]}" $B/security-safety-risk-management/procedures/:id
curl -s "${H[@]}" -X PATCH $B/security-safety-risk-management/procedures/:id -d '{}'
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/security-safety-risk-management/procedures/:id/approve
```
### `/risks`
```bash
curl -s "${H[@]}" $B/security-safety-risk-management/risks
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/security-safety-risk-management/risks -d '{"title": "demo title"}'
curl -s "${H[@]}" $B/security-safety-risk-management/risks/:id
curl -s "${H[@]}" -X PATCH $B/security-safety-risk-management/risks/:id -d '{}'
```
### `/security-plans`
```bash
curl -s "${H[@]}" $B/security-safety-risk-management/security-plans
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/security-safety-risk-management/security-plans -d '{"title": "demo title"}'
curl -s "${H[@]}" $B/security-safety-risk-management/security-plans/:id
curl -s "${H[@]}" -X PATCH $B/security-safety-risk-management/security-plans/:id -d '{}'
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/security-safety-risk-management/security-plans/:id/approve
```
### `/visitors`
```bash
curl -s "${H[@]}" $B/security-safety-risk-management/visitors
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/security-safety-risk-management/visitors -d '{"title": "demo title"}'
curl -s "${H[@]}" $B/security-safety-risk-management/visitors/:id
curl -s "${H[@]}" -X PATCH $B/security-safety-risk-management/visitors/:id -d '{}'
```

## squad-player-coordination

### `/availability`
```bash
curl -s "${H[@]}" $B/squad-player-coordination/availability
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/squad-player-coordination/availability -d '{"playerId": "22222222-2222-4222-8222-222222222201", "availabilityStatus": "demo availabilityStatus", "sourceModule": "demo sourceModule"}'
curl -s "${H[@]}" $B/squad-player-coordination/availability/:id
curl -s "${H[@]}" -X PATCH $B/squad-player-coordination/availability/:id -d '{}'
```
### `/calendars`
```bash
curl -s "${H[@]}" $B/squad-player-coordination/calendars
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/squad-player-coordination/calendars -d '{"playerId": "22222222-2222-4222-8222-222222222201", "title": "demo title"}'
curl -s "${H[@]}" $B/squad-player-coordination/calendars/:id
curl -s "${H[@]}" -X PATCH $B/squad-player-coordination/calendars/:id -d '{}'
```
### `/emergency-contacts`
```bash
curl -s "${H[@]}" $B/squad-player-coordination/emergency-contacts
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/squad-player-coordination/emergency-contacts -d '{"playerId": "22222222-2222-4222-8222-222222222201", "contactName": "demo contactName"}'
curl -s "${H[@]}" $B/squad-player-coordination/emergency-contacts/:id
curl -s "${H[@]}" -X PATCH $B/squad-player-coordination/emergency-contacts/:id -d '{}'
```
### `/memberships`
```bash
curl -s "${H[@]}" $B/squad-player-coordination/memberships
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/squad-player-coordination/memberships -d '{"squadId": "22222222-2222-4222-8222-222222222201", "playerId": "22222222-2222-4222-8222-222222222201"}'
curl -s "${H[@]}" $B/squad-player-coordination/memberships/:id
curl -s "${H[@]}" -X PATCH $B/squad-player-coordination/memberships/:id -d '{}'
```
### `/onboarding-tasks`
```bash
curl -s "${H[@]}" $B/squad-player-coordination/onboarding-tasks
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/squad-player-coordination/onboarding-tasks -d '{"playerId": "22222222-2222-4222-8222-222222222201", "department": "demo department", "title": "demo title"}'
curl -s "${H[@]}" $B/squad-player-coordination/onboarding-tasks/:id
curl -s "${H[@]}" -X PATCH $B/squad-player-coordination/onboarding-tasks/:id -d '{}'
```
### `/players`
```bash
curl -s "${H[@]}" $B/squad-player-coordination/players
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/squad-player-coordination/players -d '{"fullName": "demo fullName"}'
curl -s "${H[@]}" $B/squad-player-coordination/players/:id
curl -s "${H[@]}" -X PATCH $B/squad-player-coordination/players/:id -d '{}'
```
### `/selections`
```bash
curl -s "${H[@]}" $B/squad-player-coordination/selections
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/squad-player-coordination/selections -d '{"fixtureId": "22222222-2222-4222-8222-222222222201", "playerId": "22222222-2222-4222-8222-222222222201"}'
curl -s "${H[@]}" $B/squad-player-coordination/selections/:id
curl -s "${H[@]}" -X PATCH $B/squad-player-coordination/selections/:id -d '{}'
curl -s "${H[@]}" -X POST $B/squad-player-coordination/selections/:id/approve
curl -s "${H[@]}" -X POST $B/squad-player-coordination/selections/:id/reject
```
### `/squads`
```bash
curl -s "${H[@]}" $B/squad-player-coordination/squads
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/squad-player-coordination/squads -d '{"name": "demo name", "season": "demo season"}'
curl -s "${H[@]}" $B/squad-player-coordination/squads/:id
curl -s "${H[@]}" -X PATCH $B/squad-player-coordination/squads/:id -d '{}'
```

## staff-management-human-resources

### `/contracts`
```bash
curl -s "${H[@]}" $B/staff-management-human-resources/contracts
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/staff-management-human-resources/contracts -d '{"staffId": "22222222-2222-4222-8222-222222222201"}'
curl -s "${H[@]}" $B/staff-management-human-resources/contracts/:id
curl -s "${H[@]}" -X PATCH $B/staff-management-human-resources/contracts/:id -d '{}'
```
### `/department-transfers`
```bash
curl -s "${H[@]}" $B/staff-management-human-resources/department-transfers
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/staff-management-human-resources/department-transfers -d '{"staffId": "22222222-2222-4222-8222-222222222201", "toDepartmentId": "22222222-2222-4222-8222-222222222201"}'
curl -s "${H[@]}" $B/staff-management-human-resources/department-transfers/:id
curl -s "${H[@]}" -X PATCH $B/staff-management-human-resources/department-transfers/:id -d '{}'
curl -s "${H[@]}" -X POST $B/staff-management-human-resources/department-transfers/:id/approve
curl -s "${H[@]}" -X POST $B/staff-management-human-resources/department-transfers/:id/reject
```
### `/disciplinary-cases`
```bash
curl -s "${H[@]}" $B/staff-management-human-resources/disciplinary-cases
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/staff-management-human-resources/disciplinary-cases -d '{"staffId": "22222222-2222-4222-8222-222222222201", "summary": "demo summary"}'
curl -s "${H[@]}" $B/staff-management-human-resources/disciplinary-cases/:id
curl -s "${H[@]}" -X PATCH $B/staff-management-human-resources/disciplinary-cases/:id -d '{}'
```
### `/documents`
```bash
curl -s "${H[@]}" $B/staff-management-human-resources/documents
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/staff-management-human-resources/documents -d '{"staffId": "22222222-2222-4222-8222-222222222201", "docType": "demo docType"}'
curl -s "${H[@]}" $B/staff-management-human-resources/documents/:id
curl -s "${H[@]}" -X PATCH $B/staff-management-human-resources/documents/:id -d '{}'
```
### `/feedback`
```bash
curl -s "${H[@]}" $B/staff-management-human-resources/feedback
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/staff-management-human-resources/feedback -d '{}'
curl -s "${H[@]}" $B/staff-management-human-resources/feedback/:id
curl -s "${H[@]}" -X PATCH $B/staff-management-human-resources/feedback/:id -d '{}'
```
### `/grievances`
```bash
curl -s "${H[@]}" $B/staff-management-human-resources/grievances
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/staff-management-human-resources/grievances -d '{"staffId": "22222222-2222-4222-8222-222222222201", "summary": "demo summary"}'
curl -s "${H[@]}" $B/staff-management-human-resources/grievances/:id
curl -s "${H[@]}" -X PATCH $B/staff-management-human-resources/grievances/:id -d '{}'
```
### `/leave-requests`
```bash
curl -s "${H[@]}" $B/staff-management-human-resources/leave-requests
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/staff-management-human-resources/leave-requests -d '{"staffId": "22222222-2222-4222-8222-222222222201", "startsOn": "2026-12-12", "endsOn": "2026-12-12"}'
curl -s "${H[@]}" $B/staff-management-human-resources/leave-requests/:id
curl -s "${H[@]}" -X PATCH $B/staff-management-human-resources/leave-requests/:id -d '{}'
curl -s "${H[@]}" -X POST $B/staff-management-human-resources/leave-requests/:id/approve
curl -s "${H[@]}" -X POST $B/staff-management-human-resources/leave-requests/:id/reject
```
### `/offboarding-tasks`
```bash
curl -s "${H[@]}" $B/staff-management-human-resources/offboarding-tasks
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/staff-management-human-resources/offboarding-tasks -d '{"staffId": "22222222-2222-4222-8222-222222222201", "title": "demo title"}'
curl -s "${H[@]}" $B/staff-management-human-resources/offboarding-tasks/:id
curl -s "${H[@]}" -X PATCH $B/staff-management-human-resources/offboarding-tasks/:id -d '{}'
```
### `/onboarding-tasks`
```bash
curl -s "${H[@]}" $B/staff-management-human-resources/onboarding-tasks
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/staff-management-human-resources/onboarding-tasks -d '{"staffId": "22222222-2222-4222-8222-222222222201", "title": "demo title"}'
curl -s "${H[@]}" $B/staff-management-human-resources/onboarding-tasks/:id
curl -s "${H[@]}" -X PATCH $B/staff-management-human-resources/onboarding-tasks/:id -d '{}'
```
### `/performance-reviews`
```bash
curl -s "${H[@]}" $B/staff-management-human-resources/performance-reviews
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/staff-management-human-resources/performance-reviews -d '{"staffId": "22222222-2222-4222-8222-222222222201"}'
curl -s "${H[@]}" $B/staff-management-human-resources/performance-reviews/:id
curl -s "${H[@]}" -X PATCH $B/staff-management-human-resources/performance-reviews/:id -d '{}'
```
### `/shifts`
```bash
curl -s "${H[@]}" $B/staff-management-human-resources/shifts
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/staff-management-human-resources/shifts -d '{"staffId": "22222222-2222-4222-8222-222222222201", "shiftDate": "2026-12-12"}'
curl -s "${H[@]}" $B/staff-management-human-resources/shifts/:id
curl -s "${H[@]}" -X PATCH $B/staff-management-human-resources/shifts/:id -d '{}'
```
### `/staff`
```bash
curl -s "${H[@]}" $B/staff-management-human-resources/staff
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/staff-management-human-resources/staff -d '{"fullName": "demo fullName", "jobTitle": "demo jobTitle"}'
curl -s "${H[@]}" $B/staff-management-human-resources/staff/:id
curl -s "${H[@]}" -X PATCH $B/staff-management-human-resources/staff/:id -d '{}'
```
### `/training-records`
```bash
curl -s "${H[@]}" $B/staff-management-human-resources/training-records
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/staff-management-human-resources/training-records -d '{"staffId": "22222222-2222-4222-8222-222222222201", "course": "demo course"}'
curl -s "${H[@]}" $B/staff-management-human-resources/training-records/:id
curl -s "${H[@]}" -X PATCH $B/staff-management-human-resources/training-records/:id -d '{}'
```

## suspension-player-eligibility-management

### `/appeals`
```bash
curl -s "${H[@]}" $B/suspension-player-eligibility-management/appeals
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/suspension-player-eligibility-management/appeals -d '{"suspensionId": "22222222-2222-4222-8222-222222222201"}'
curl -s "${H[@]}" $B/suspension-player-eligibility-management/appeals/:id
curl -s "${H[@]}" -X PATCH $B/suspension-player-eligibility-management/appeals/:id -d '{}'
```
### `/card-events`
```bash
curl -s "${H[@]}" $B/suspension-player-eligibility-management/card-events
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/suspension-player-eligibility-management/card-events -d '{"playerId": "22222222-2222-4222-8222-222222222201", "competition": "demo competition", "cardType": "demo cardType", "occurredOn": "2026-12-12"}'
curl -s "${H[@]}" $B/suspension-player-eligibility-management/card-events/:id
curl -s "${H[@]}" -X PATCH $B/suspension-player-eligibility-management/card-events/:id -d '{}'
```
### `/eligibility-checks`
```bash
curl -s "${H[@]}" $B/suspension-player-eligibility-management/eligibility-checks
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/suspension-player-eligibility-management/eligibility-checks -d '{"fixtureId": "22222222-2222-4222-8222-222222222201", "playerId": "22222222-2222-4222-8222-222222222201"}'
curl -s "${H[@]}" $B/suspension-player-eligibility-management/eligibility-checks/:id
curl -s "${H[@]}" -X PATCH $B/suspension-player-eligibility-management/eligibility-checks/:id -d '{}'
```
### `/internal-restrictions`
```bash
curl -s "${H[@]}" $B/suspension-player-eligibility-management/internal-restrictions
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/suspension-player-eligibility-management/internal-restrictions -d '{"playerId": "22222222-2222-4222-8222-222222222201", "restrictionType": "demo restrictionType"}'
curl -s "${H[@]}" $B/suspension-player-eligibility-management/internal-restrictions/:id
curl -s "${H[@]}" -X PATCH $B/suspension-player-eligibility-management/internal-restrictions/:id -d '{}'
curl -s "${H[@]}" -X POST $B/suspension-player-eligibility-management/internal-restrictions/:id/approve
curl -s "${H[@]}" -X POST $B/suspension-player-eligibility-management/internal-restrictions/:id/reject
```
### `/reports`
```bash
curl -s "${H[@]}" $B/suspension-player-eligibility-management/reports
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/suspension-player-eligibility-management/reports -d '{"title": "demo title"}'
curl -s "${H[@]}" $B/suspension-player-eligibility-management/reports/:id
curl -s "${H[@]}" -X PATCH $B/suspension-player-eligibility-management/reports/:id -d '{}'
```
### `/squad-alerts`
```bash
curl -s "${H[@]}" $B/suspension-player-eligibility-management/squad-alerts
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/suspension-player-eligibility-management/squad-alerts -d '{"fixtureId": "22222222-2222-4222-8222-222222222201", "playerId": "22222222-2222-4222-8222-222222222201", "alertType": "demo alertType"}'
curl -s "${H[@]}" $B/suspension-player-eligibility-management/squad-alerts/:id
curl -s "${H[@]}" -X PATCH $B/suspension-player-eligibility-management/squad-alerts/:id -d '{}'
```
### `/suspension-matches`
```bash
curl -s "${H[@]}" $B/suspension-player-eligibility-management/suspension-matches
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/suspension-player-eligibility-management/suspension-matches -d '{"suspensionId": "22222222-2222-4222-8222-222222222201", "fixtureId": "22222222-2222-4222-8222-222222222201"}'
curl -s "${H[@]}" $B/suspension-player-eligibility-management/suspension-matches/:id
curl -s "${H[@]}" -X PATCH $B/suspension-player-eligibility-management/suspension-matches/:id -d '{}'
```
### `/suspensions`
```bash
curl -s "${H[@]}" $B/suspension-player-eligibility-management/suspensions
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/suspension-player-eligibility-management/suspensions -d '{"playerId": "22222222-2222-4222-8222-222222222201", "competition": "demo competition", "reason": "demo reason", "matchesBanned": 1}'
curl -s "${H[@]}" $B/suspension-player-eligibility-management/suspensions/:id
curl -s "${H[@]}" -X PATCH $B/suspension-player-eligibility-management/suspensions/:id -d '{}'
```
### `/threshold-rules`
```bash
curl -s "${H[@]}" $B/suspension-player-eligibility-management/threshold-rules
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/suspension-player-eligibility-management/threshold-rules -d '{"competition": "demo competition", "ruleVersion": "demo ruleVersion"}'
curl -s "${H[@]}" $B/suspension-player-eligibility-management/threshold-rules/:id
curl -s "${H[@]}" -X PATCH $B/suspension-player-eligibility-management/threshold-rules/:id -d '{}'
curl -s "${H[@]}" -X POST $B/suspension-player-eligibility-management/threshold-rules/:id/approve
curl -s "${H[@]}" -X POST $B/suspension-player-eligibility-management/threshold-rules/:id/reject
```

## tactical-strategy-decision-management

### `/decision-options`
```bash
curl -s "${H[@]}" $B/tactical-strategy-decision-management/decision-options
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/tactical-strategy-decision-management/decision-options -d '{"decisionId": "22222222-2222-4222-8222-222222222201", "option": "demo option"}'
curl -s "${H[@]}" $B/tactical-strategy-decision-management/decision-options/:id
curl -s "${H[@]}" -X PATCH $B/tactical-strategy-decision-management/decision-options/:id -d '{}'
```
### `/decisions`
```bash
curl -s "${H[@]}" $B/tactical-strategy-decision-management/decisions
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/tactical-strategy-decision-management/decisions -d '{"title": "demo title"}'
curl -s "${H[@]}" $B/tactical-strategy-decision-management/decisions/:id
curl -s "${H[@]}" -X PATCH $B/tactical-strategy-decision-management/decisions/:id -d '{}'
curl -s "${H[@]}" -X POST $B/tactical-strategy-decision-management/decisions/:id/approve
curl -s "${H[@]}" -X POST $B/tactical-strategy-decision-management/decisions/:id/reject
```
### `/formations`
```bash
curl -s "${H[@]}" $B/tactical-strategy-decision-management/formations
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/tactical-strategy-decision-management/formations -d '{"name": "demo name"}'
curl -s "${H[@]}" $B/tactical-strategy-decision-management/formations/:id
curl -s "${H[@]}" -X PATCH $B/tactical-strategy-decision-management/formations/:id -d '{}'
```
### `/game-plans`
```bash
curl -s "${H[@]}" $B/tactical-strategy-decision-management/game-plans
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/tactical-strategy-decision-management/game-plans -d '{"title": "demo title"}'
curl -s "${H[@]}" $B/tactical-strategy-decision-management/game-plans/:id
curl -s "${H[@]}" -X PATCH $B/tactical-strategy-decision-management/game-plans/:id -d '{}'
curl -s "${H[@]}" -X POST $B/tactical-strategy-decision-management/game-plans/:id/approve
curl -s "${H[@]}" -X POST $B/tactical-strategy-decision-management/game-plans/:id/reject
```
### `/lineups`
```bash
curl -s "${H[@]}" $B/tactical-strategy-decision-management/lineups
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/tactical-strategy-decision-management/lineups -d '{"gamePlanId": "22222222-2222-4222-8222-222222222201"}'
curl -s "${H[@]}" $B/tactical-strategy-decision-management/lineups/:id
curl -s "${H[@]}" -X PATCH $B/tactical-strategy-decision-management/lineups/:id -d '{}'
curl -s "${H[@]}" -X POST $B/tactical-strategy-decision-management/lineups/:id/approve
curl -s "${H[@]}" -X POST $B/tactical-strategy-decision-management/lineups/:id/reject
```
### `/opposition-analyses`
```bash
curl -s "${H[@]}" $B/tactical-strategy-decision-management/opposition-analyses
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/tactical-strategy-decision-management/opposition-analyses -d '{"opponent": "demo opponent"}'
curl -s "${H[@]}" $B/tactical-strategy-decision-management/opposition-analyses/:id
curl -s "${H[@]}" -X PATCH $B/tactical-strategy-decision-management/opposition-analyses/:id -d '{}'
```
### `/player-roles`
```bash
curl -s "${H[@]}" $B/tactical-strategy-decision-management/player-roles
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/tactical-strategy-decision-management/player-roles -d '{"gamePlanId": "22222222-2222-4222-8222-222222222201", "playerId": "22222222-2222-4222-8222-222222222201", "role": "demo role"}'
curl -s "${H[@]}" $B/tactical-strategy-decision-management/player-roles/:id
curl -s "${H[@]}" -X PATCH $B/tactical-strategy-decision-management/player-roles/:id -d '{}'
```
### `/set-pieces`
```bash
curl -s "${H[@]}" $B/tactical-strategy-decision-management/set-pieces
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/tactical-strategy-decision-management/set-pieces -d '{"name": "demo name"}'
curl -s "${H[@]}" $B/tactical-strategy-decision-management/set-pieces/:id
curl -s "${H[@]}" -X PATCH $B/tactical-strategy-decision-management/set-pieces/:id -d '{}'
```
### `/video-sessions`
```bash
curl -s "${H[@]}" $B/tactical-strategy-decision-management/video-sessions
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/tactical-strategy-decision-management/video-sessions -d '{"title": "demo title"}'
curl -s "${H[@]}" $B/tactical-strategy-decision-management/video-sessions/:id
curl -s "${H[@]}" -X PATCH $B/tactical-strategy-decision-management/video-sessions/:id -d '{}'
```

## team-culture-social-activities-team-bonding

### `/birthdays`
```bash
curl -s "${H[@]}" $B/team-culture-social-activities-team-bonding/birthdays
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/team-culture-social-activities-team-bonding/birthdays -d '{"personName": "demo personName", "birthday": "2026-12-12"}'
curl -s "${H[@]}" $B/team-culture-social-activities-team-bonding/birthdays/:id
curl -s "${H[@]}" -X PATCH $B/team-culture-social-activities-team-bonding/birthdays/:id -d '{}'
```
### `/celebrations`
```bash
curl -s "${H[@]}" $B/team-culture-social-activities-team-bonding/celebrations
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/team-culture-social-activities-team-bonding/celebrations -d '{"title": "demo title", "celebrationType": "demo celebrationType"}'
curl -s "${H[@]}" $B/team-culture-social-activities-team-bonding/celebrations/:id
curl -s "${H[@]}" -X PATCH $B/team-culture-social-activities-team-bonding/celebrations/:id -d '{}'
```
### `/dietary-requirements`
```bash
curl -s "${H[@]}" $B/team-culture-social-activities-team-bonding/dietary-requirements
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/team-culture-social-activities-team-bonding/dietary-requirements -d '{"personId": "22222222-2222-4222-8222-222222222201", "requirement": "demo requirement"}'
curl -s "${H[@]}" $B/team-culture-social-activities-team-bonding/dietary-requirements/:id
curl -s "${H[@]}" -X PATCH $B/team-culture-social-activities-team-bonding/dietary-requirements/:id -d '{}'
```
### `/dinner-plans`
```bash
curl -s "${H[@]}" $B/team-culture-social-activities-team-bonding/dinner-plans
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/team-culture-social-activities-team-bonding/dinner-plans -d '{"eventId": "22222222-2222-4222-8222-222222222201", "restaurant": "demo restaurant"}'
curl -s "${H[@]}" $B/team-culture-social-activities-team-bonding/dinner-plans/:id
curl -s "${H[@]}" -X PATCH $B/team-culture-social-activities-team-bonding/dinner-plans/:id -d '{}'
```
### `/events`
```bash
curl -s "${H[@]}" $B/team-culture-social-activities-team-bonding/events
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/team-culture-social-activities-team-bonding/events -d '{"title": "demo title", "eventType": "demo eventType", "startsAt": "2026-12-12T15:00:00Z"}'
curl -s "${H[@]}" $B/team-culture-social-activities-team-bonding/events/:id
curl -s "${H[@]}" -X PATCH $B/team-culture-social-activities-team-bonding/events/:id -d '{}'
```
### `/expenses`
```bash
curl -s "${H[@]}" $B/team-culture-social-activities-team-bonding/expenses
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/team-culture-social-activities-team-bonding/expenses -d '{"eventId": "22222222-2222-4222-8222-222222222201", "description": "demo description", "amount": 1}'
curl -s "${H[@]}" $B/team-culture-social-activities-team-bonding/expenses/:id
curl -s "${H[@]}" -X PATCH $B/team-culture-social-activities-team-bonding/expenses/:id -d '{}'
```
### `/feedback`
```bash
curl -s "${H[@]}" $B/team-culture-social-activities-team-bonding/feedback
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/team-culture-social-activities-team-bonding/feedback -d '{"eventId": "22222222-2222-4222-8222-222222222201"}'
curl -s "${H[@]}" $B/team-culture-social-activities-team-bonding/feedback/:id
curl -s "${H[@]}" -X PATCH $B/team-culture-social-activities-team-bonding/feedback/:id -d '{}'
```
### `/recognitions`
```bash
curl -s "${H[@]}" $B/team-culture-social-activities-team-bonding/recognitions
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/team-culture-social-activities-team-bonding/recognitions -d '{"title": "demo title"}'
curl -s "${H[@]}" $B/team-culture-social-activities-team-bonding/recognitions/:id
curl -s "${H[@]}" -X PATCH $B/team-culture-social-activities-team-bonding/recognitions/:id -d '{}'
```
### `/rsvps`
```bash
curl -s "${H[@]}" $B/team-culture-social-activities-team-bonding/rsvps
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/team-culture-social-activities-team-bonding/rsvps -d '{"eventId": "22222222-2222-4222-8222-222222222201", "personId": "22222222-2222-4222-8222-222222222201"}'
curl -s "${H[@]}" $B/team-culture-social-activities-team-bonding/rsvps/:id
curl -s "${H[@]}" -X PATCH $B/team-culture-social-activities-team-bonding/rsvps/:id -d '{}'
```
### `/social-budgets`
```bash
curl -s "${H[@]}" $B/team-culture-social-activities-team-bonding/social-budgets
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/team-culture-social-activities-team-bonding/social-budgets -d '{"season": "demo season", "amount": 1}'
curl -s "${H[@]}" $B/team-culture-social-activities-team-bonding/social-budgets/:id
curl -s "${H[@]}" -X PATCH $B/team-culture-social-activities-team-bonding/social-budgets/:id -d '{}'
```
### `/traditions`
```bash
curl -s "${H[@]}" $B/team-culture-social-activities-team-bonding/traditions
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/team-culture-social-activities-team-bonding/traditions -d '{"title": "demo title"}'
curl -s "${H[@]}" $B/team-culture-social-activities-team-bonding/traditions/:id
curl -s "${H[@]}" -X PATCH $B/team-culture-social-activities-team-bonding/traditions/:id -d '{}'
```
### `/transport`
```bash
curl -s "${H[@]}" $B/team-culture-social-activities-team-bonding/transport
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/team-culture-social-activities-team-bonding/transport -d '{"eventId": "22222222-2222-4222-8222-222222222201"}'
curl -s "${H[@]}" $B/team-culture-social-activities-team-bonding/transport/:id
curl -s "${H[@]}" -X PATCH $B/team-culture-social-activities-team-bonding/transport/:id -d '{}'
```

## travel-accommodation-relocation

### `/accommodations`
```bash
curl -s "${H[@]}" $B/travel-accommodation-relocation/accommodations
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/travel-accommodation-relocation/accommodations -d '{"name": "demo name", "accommodationType": "demo accommodationType"}'
curl -s "${H[@]}" $B/travel-accommodation-relocation/accommodations/:id
curl -s "${H[@]}" -X PATCH $B/travel-accommodation-relocation/accommodations/:id -d '{}'
```
### `/family-travel`
```bash
curl -s "${H[@]}" $B/travel-accommodation-relocation/family-travel
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/travel-accommodation-relocation/family-travel -d '{"personId": "22222222-2222-4222-8222-222222222201", "familyMemberName": "demo familyMemberName"}'
curl -s "${H[@]}" $B/travel-accommodation-relocation/family-travel/:id
curl -s "${H[@]}" -X PATCH $B/travel-accommodation-relocation/family-travel/:id -d '{}'
```
### `/housing-support`
```bash
curl -s "${H[@]}" $B/travel-accommodation-relocation/housing-support
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/travel-accommodation-relocation/housing-support -d '{"caseId": "22222222-2222-4222-8222-222222222201"}'
curl -s "${H[@]}" $B/travel-accommodation-relocation/housing-support/:id
curl -s "${H[@]}" -X PATCH $B/travel-accommodation-relocation/housing-support/:id -d '{}'
```
### `/relocation-cases`
```bash
curl -s "${H[@]}" $B/travel-accommodation-relocation/relocation-cases
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/travel-accommodation-relocation/relocation-cases -d '{"personId": "22222222-2222-4222-8222-222222222201", "personType": "demo personType"}'
curl -s "${H[@]}" $B/travel-accommodation-relocation/relocation-cases/:id
curl -s "${H[@]}" -X PATCH $B/travel-accommodation-relocation/relocation-cases/:id -d '{}'
```
### `/relocation-tasks`
```bash
curl -s "${H[@]}" $B/travel-accommodation-relocation/relocation-tasks
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/travel-accommodation-relocation/relocation-tasks -d '{"caseId": "22222222-2222-4222-8222-222222222201", "title": "demo title"}'
curl -s "${H[@]}" $B/travel-accommodation-relocation/relocation-tasks/:id
curl -s "${H[@]}" -X PATCH $B/travel-accommodation-relocation/relocation-tasks/:id -d '{}'
```
### `/reservations`
```bash
curl -s "${H[@]}" $B/travel-accommodation-relocation/reservations
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/travel-accommodation-relocation/reservations -d '{"accommodationId": "22222222-2222-4222-8222-222222222201", "checkIn": "2026-12-12", "checkOut": "2026-12-12"}'
curl -s "${H[@]}" $B/travel-accommodation-relocation/reservations/:id
curl -s "${H[@]}" -X PATCH $B/travel-accommodation-relocation/reservations/:id -d '{}'
curl -s "${H[@]}" -X POST $B/travel-accommodation-relocation/reservations/:id/approve
curl -s "${H[@]}" -X POST $B/travel-accommodation-relocation/reservations/:id/reject
```
### `/room-allocations`
```bash
curl -s "${H[@]}" $B/travel-accommodation-relocation/room-allocations
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/travel-accommodation-relocation/room-allocations -d '{"reservationId": "22222222-2222-4222-8222-222222222201", "personId": "22222222-2222-4222-8222-222222222201"}'
curl -s "${H[@]}" $B/travel-accommodation-relocation/room-allocations/:id
curl -s "${H[@]}" -X PATCH $B/travel-accommodation-relocation/room-allocations/:id -d '{}'
```
### `/visa-applications`
```bash
curl -s "${H[@]}" $B/travel-accommodation-relocation/visa-applications
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/travel-accommodation-relocation/visa-applications -d '{"personId": "22222222-2222-4222-8222-222222222201", "visaType": "demo visaType"}'
curl -s "${H[@]}" $B/travel-accommodation-relocation/visa-applications/:id
curl -s "${H[@]}" -X PATCH $B/travel-accommodation-relocation/visa-applications/:id -d '{}'
```

## travel-logistics-management

### `/bookings`
```bash
curl -s "${H[@]}" $B/travel-logistics-management/bookings
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/travel-logistics-management/bookings -d '{"tripId": "22222222-2222-4222-8222-222222222201", "bookingType": "demo bookingType"}'
curl -s "${H[@]}" $B/travel-logistics-management/bookings/:id
curl -s "${H[@]}" -X PATCH $B/travel-logistics-management/bookings/:id -d '{}'
```
### `/disruptions`
```bash
curl -s "${H[@]}" $B/travel-logistics-management/disruptions
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/travel-logistics-management/disruptions -d '{"tripId": "22222222-2222-4222-8222-222222222201", "description": "demo description"}'
curl -s "${H[@]}" $B/travel-logistics-management/disruptions/:id
curl -s "${H[@]}" -X PATCH $B/travel-logistics-management/disruptions/:id -d '{}'
```
### `/equipment-shipments`
```bash
curl -s "${H[@]}" $B/travel-logistics-management/equipment-shipments
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/travel-logistics-management/equipment-shipments -d '{"tripId": "22222222-2222-4222-8222-222222222201", "description": "demo description"}'
curl -s "${H[@]}" $B/travel-logistics-management/equipment-shipments/:id
curl -s "${H[@]}" -X PATCH $B/travel-logistics-management/equipment-shipments/:id -d '{}'
```
### `/itineraries`
```bash
curl -s "${H[@]}" $B/travel-logistics-management/itineraries
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/travel-logistics-management/itineraries -d '{"tripId": "22222222-2222-4222-8222-222222222201", "title": "demo title"}'
curl -s "${H[@]}" $B/travel-logistics-management/itineraries/:id
curl -s "${H[@]}" -X PATCH $B/travel-logistics-management/itineraries/:id -d '{}'
```
### `/transfers`
```bash
curl -s "${H[@]}" $B/travel-logistics-management/transfers
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/travel-logistics-management/transfers -d '{"tripId": "22222222-2222-4222-8222-222222222201"}'
curl -s "${H[@]}" $B/travel-logistics-management/transfers/:id
curl -s "${H[@]}" -X PATCH $B/travel-logistics-management/transfers/:id -d '{}'
```
### `/travel-documents`
```bash
curl -s "${H[@]}" $B/travel-logistics-management/travel-documents
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/travel-logistics-management/travel-documents -d '{"tripId": "22222222-2222-4222-8222-222222222201", "personId": "22222222-2222-4222-8222-222222222201", "docType": "demo docType"}'
curl -s "${H[@]}" $B/travel-logistics-management/travel-documents/:id
curl -s "${H[@]}" -X PATCH $B/travel-logistics-management/travel-documents/:id -d '{}'
```
### `/travel-safety-plans`
```bash
curl -s "${H[@]}" $B/travel-logistics-management/travel-safety-plans
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/travel-logistics-management/travel-safety-plans -d '{"tripId": "22222222-2222-4222-8222-222222222201"}'
curl -s "${H[@]}" $B/travel-logistics-management/travel-safety-plans/:id
curl -s "${H[@]}" -X PATCH $B/travel-logistics-management/travel-safety-plans/:id -d '{}'
curl -s "${H[@]}" -X POST $B/travel-logistics-management/travel-safety-plans/:id/approve
curl -s "${H[@]}" -X POST $B/travel-logistics-management/travel-safety-plans/:id/reject
```
### `/traveller-manifest`
```bash
curl -s "${H[@]}" $B/travel-logistics-management/traveller-manifest
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/travel-logistics-management/traveller-manifest -d '{"tripId": "22222222-2222-4222-8222-222222222201", "personId": "22222222-2222-4222-8222-222222222201"}'
curl -s "${H[@]}" $B/travel-logistics-management/traveller-manifest/:id
curl -s "${H[@]}" -X PATCH $B/travel-logistics-management/traveller-manifest/:id -d '{}'
```
### `/trips`
```bash
curl -s "${H[@]}" $B/travel-logistics-management/trips
curl -s "${H[@]}" -H "Idempotency-Key: $(uuidgen)" -X POST $B/travel-logistics-management/trips -d '{"title": "demo title", "tripType": "demo tripType", "departsAt": "2026-12-12T15:00:00Z"}'
curl -s "${H[@]}" $B/travel-logistics-management/trips/:id
curl -s "${H[@]}" -X PATCH $B/travel-logistics-management/trips/:id -d '{}'
```
