export const REL_EVENT_NAMES = {
  agentCommunications: {
    created: "rel.agent_communications.created",
    updated: "rel.agent_communications.updated",
  },
  concernsRequests: {
    created: "rel.concerns_requests.created",
    updated: "rel.concerns_requests.updated",
    open: "rel.concerns_requests.open",
    in_progress: "rel.concerns_requests.in_progress",
    resolved: "rel.concerns_requests.resolved",
  },
  contractDiscussions: {
    created: "rel.contract_discussions.created",
    updated: "rel.contract_discussions.updated",
    planned: "rel.contract_discussions.planned",
    held: "rel.contract_discussions.held",
    cancelled: "rel.contract_discussions.cancelled",
  },
  developmentObjectives: {
    created: "rel.development_objectives.created",
    updated: "rel.development_objectives.updated",
    active: "rel.development_objectives.active",
    achieved: "rel.development_objectives.achieved",
    dropped: "rel.development_objectives.dropped",
  },
  exitInterviews: {
    created: "rel.exit_interviews.created",
    updated: "rel.exit_interviews.updated",
    scheduled: "rel.exit_interviews.scheduled",
    held: "rel.exit_interviews.held",
  },
  feedbackSessions: {
    created: "rel.feedback_sessions.created",
    updated: "rel.feedback_sessions.updated",
    scheduled: "rel.feedback_sessions.scheduled",
    held: "rel.feedback_sessions.held",
  },
  grievances: {
    created: "rel.grievances.created",
    updated: "rel.grievances.updated",
    received: "rel.grievances.received",
    under_review: "rel.grievances.under_review",
    resolved: "rel.grievances.resolved",
    closed: "rel.grievances.closed",
  },
  leadershipGroup: {
    created: "rel.leadership_group.created",
    updated: "rel.leadership_group.updated",
    active: "rel.leadership_group.active",
    ended: "rel.leadership_group.ended",
  },
  meetings: {
    created: "rel.meetings.created",
    updated: "rel.meetings.updated",
    scheduled: "rel.meetings.scheduled",
    held: "rel.meetings.held",
    cancelled: "rel.meetings.cancelled",
  },
  mentoring: {
    created: "rel.mentoring.created",
    updated: "rel.mentoring.updated",
    active: "rel.mentoring.active",
    ended: "rel.mentoring.ended",
  },
  recognitions: {
    created: "rel.recognitions.created",
    updated: "rel.recognitions.updated",
  },
  surveyResponses: {
    created: "rel.survey_responses.created",
    updated: "rel.survey_responses.updated",
  },
  surveys: {
    created: "rel.surveys.created",
    updated: "rel.surveys.updated",
    draft: "rel.surveys.draft",
    open: "rel.surveys.open",
    closed: "rel.surveys.closed",
  },
} as const;

type DeepValueOf<T> =
  T extends string
    ? T
    : T extends object
      ? { [K in keyof T]: DeepValueOf<T[K]> }[keyof T]
      : never;

export type RelEventName =
  DeepValueOf<typeof REL_EVENT_NAMES>;
