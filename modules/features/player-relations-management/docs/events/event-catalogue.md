# Event catalogue — player relations management

Domain events emitted by this module (53 types).

| Event key | Name |
|---|---|
| `agentCommunications.created` | `rel.agent_communications.created` |
| `agentCommunications.updated` | `rel.agent_communications.updated` |
| `concernsRequests.created` | `rel.concerns_requests.created` |
| `concernsRequests.updated` | `rel.concerns_requests.updated` |
| `concernsRequests.open` | `rel.concerns_requests.open` |
| `concernsRequests.in_progress` | `rel.concerns_requests.in_progress` |
| `concernsRequests.resolved` | `rel.concerns_requests.resolved` |
| `contractDiscussions.created` | `rel.contract_discussions.created` |
| `contractDiscussions.updated` | `rel.contract_discussions.updated` |
| `contractDiscussions.planned` | `rel.contract_discussions.planned` |
| `contractDiscussions.held` | `rel.contract_discussions.held` |
| `contractDiscussions.cancelled` | `rel.contract_discussions.cancelled` |
| `developmentObjectives.created` | `rel.development_objectives.created` |
| `developmentObjectives.updated` | `rel.development_objectives.updated` |
| `developmentObjectives.active` | `rel.development_objectives.active` |
| `developmentObjectives.achieved` | `rel.development_objectives.achieved` |
| `developmentObjectives.dropped` | `rel.development_objectives.dropped` |
| `exitInterviews.created` | `rel.exit_interviews.created` |
| `exitInterviews.updated` | `rel.exit_interviews.updated` |
| `exitInterviews.scheduled` | `rel.exit_interviews.scheduled` |
| `exitInterviews.held` | `rel.exit_interviews.held` |
| `feedbackSessions.created` | `rel.feedback_sessions.created` |
| `feedbackSessions.updated` | `rel.feedback_sessions.updated` |
| `feedbackSessions.scheduled` | `rel.feedback_sessions.scheduled` |
| `feedbackSessions.held` | `rel.feedback_sessions.held` |
| `grievances.created` | `rel.grievances.created` |
| `grievances.updated` | `rel.grievances.updated` |
| `grievances.received` | `rel.grievances.received` |
| `grievances.under_review` | `rel.grievances.under_review` |
| `grievances.resolved` | `rel.grievances.resolved` |
| `grievances.closed` | `rel.grievances.closed` |
| `leadershipGroup.created` | `rel.leadership_group.created` |
| `leadershipGroup.updated` | `rel.leadership_group.updated` |
| `leadershipGroup.active` | `rel.leadership_group.active` |
| `leadershipGroup.ended` | `rel.leadership_group.ended` |
| `meetings.created` | `rel.meetings.created` |
| `meetings.updated` | `rel.meetings.updated` |
| `meetings.scheduled` | `rel.meetings.scheduled` |
| `meetings.held` | `rel.meetings.held` |
| `meetings.cancelled` | `rel.meetings.cancelled` |
| `mentoring.created` | `rel.mentoring.created` |
| `mentoring.updated` | `rel.mentoring.updated` |
| `mentoring.active` | `rel.mentoring.active` |
| `mentoring.ended` | `rel.mentoring.ended` |
| `recognitions.created` | `rel.recognitions.created` |
| `recognitions.updated` | `rel.recognitions.updated` |
| `surveyResponses.created` | `rel.survey_responses.created` |
| `surveyResponses.updated` | `rel.survey_responses.updated` |
| `surveys.created` | `rel.surveys.created` |
| `surveys.updated` | `rel.surveys.updated` |
| `surveys.draft` | `rel.surveys.draft` |
| `surveys.open` | `rel.surveys.open` |
| `surveys.closed` | `rel.surveys.closed` |

Names follow `<module>.<domain>.<key>`; `created`, `updated` and
one event per status value are emitted automatically by the
generated services.
