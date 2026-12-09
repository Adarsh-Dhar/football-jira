# player-relations-management

Status: scaffold (all endpoints return 501).
Guide source: Section 9 - Player Relations & Management.
Permission prefix: `rel.` (restricted resources use `rel.restricted.`).

| Guide item | Route | Table | Access |
|---|---|---|---|
| One-to-one manager meetings | `/meetings` | `rel_meetings` | restricted |
| Performance feedback meetings | `/feedback-sessions` | `rel_feedback_sessions` | restricted |
| Player concerns and requests | `/concerns-requests` | `rel_concerns_requests` | restricted |
| Player grievances | `/grievances` | `rel_grievances` | restricted |
| Captain and leadership group | `/leadership-group` | `rel_leadership_group` |  |
| Development objectives | `/development-objectives` | `rel_development_objectives` |  |
| Mentoring relationships | `/mentoring` | `rel_mentoring` |  |
| Agent communication coordination | `/agent-communications` | `rel_agent_communications` | restricted |
| Contract discussion scheduling | `/contract-discussions` | `rel_contract_discussions` | restricted |
| Player satisfaction surveys (voluntary) | `/surveys` | `rel_surveys` |  |
| Voluntary squad morale feedback | `/survey-responses` | `rel_survey_responses` | restricted |
| Player recognition and rewards | `/recognitions` | `rel_recognitions` |  |
| Exit interviews | `/exit-interviews` | `rel_exit_interviews` | restricted |

Also generated: `rel_audit_logs`, `rel_event_outbox`.

## Notes

Access to personal discussions and grievances must be restricted to named individuals.

Not built: services, repositories, jobs, events, integrations, tests.
