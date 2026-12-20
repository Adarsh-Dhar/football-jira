export const RECRUIT_EVENT_NAMES = {
  approvals: {
    created: "recruit.approvals.created",
    updated: "recruit.approvals.updated",
    pending: "recruit.approvals.pending",
    approved: "recruit.approvals.approved",
    rejected: "recruit.approvals.rejected",
  },
  dueDiligence: {
    created: "recruit.due_diligence.created",
    updated: "recruit.due_diligence.updated",
    open: "recruit.due_diligence.open",
    cleared: "recruit.due_diligence.cleared",
    flagged: "recruit.due_diligence.flagged",
  },
  medicalRequests: {
    created: "recruit.medical_requests.created",
    updated: "recruit.medical_requests.updated",
    requested: "recruit.medical_requests.requested",
    scheduled: "recruit.medical_requests.scheduled",
    completed: "recruit.medical_requests.completed",
  },
  meetings: {
    created: "recruit.meetings.created",
    updated: "recruit.meetings.updated",
    scheduled: "recruit.meetings.scheduled",
    held: "recruit.meetings.held",
    cancelled: "recruit.meetings.cancelled",
  },
  reports: {
    created: "recruit.reports.created",
    updated: "recruit.reports.updated",
    requested: "recruit.reports.requested",
    ready: "recruit.reports.ready",
  },
  scoutingAssignments: {
    created: "recruit.scouting_assignments.created",
    updated: "recruit.scouting_assignments.updated",
    assigned: "recruit.scouting_assignments.assigned",
    in_progress: "recruit.scouting_assignments.in_progress",
    completed: "recruit.scouting_assignments.completed",
    cancelled: "recruit.scouting_assignments.cancelled",
  },
  scoutingReports: {
    created: "recruit.scouting_reports.created",
    updated: "recruit.scouting_reports.updated",
    draft: "recruit.scouting_reports.draft",
    submitted: "recruit.scouting_reports.submitted",
  },
  shortlists: {
    created: "recruit.shortlists.created",
    updated: "recruit.shortlists.updated",
    open: "recruit.shortlists.open",
    closed: "recruit.shortlists.closed",
    targetAdded: "recruit.shortlists.target_added",
    targetRemoved: "recruit.shortlists.target_removed",
  },
  targets: {
    created: "recruit.targets.created",
    updated: "recruit.targets.updated",
    discovered: "recruit.targets.discovered",
    monitoring: "recruit.targets.monitoring",
    shortlisted: "recruit.targets.shortlisted",
    rejected: "recruit.targets.rejected",
    signed: "recruit.targets.signed",
  },
  trials: {
    created: "recruit.trials.created",
    updated: "recruit.trials.updated",
    planned: "recruit.trials.planned",
    active: "recruit.trials.active",
    completed: "recruit.trials.completed",
  },
  evaluationTemplates: {
    created: "recruit.evaluation_templates.created",
    updated: "recruit.evaluation_templates.updated",
    activated: "recruit.evaluation_templates.activated",
  },
  scoutVideos: {
    created: "recruit.scout_videos.created",
    updated: "recruit.scout_videos.updated",
    deleted: "recruit.scout_videos.deleted",
  },
  scoutObservations: {
    created: "recruit.scout_observations.created",
    updated: "recruit.scout_observations.updated",
    deleted: "recruit.scout_observations.deleted",
  },
  scoutVideoClips: {
    created: "recruit.scout_video_clips.created",
    updated: "recruit.scout_video_clips.updated",
    deleted: "recruit.scout_video_clips.deleted",
  },
  externalPlayers: {
    imported: "recruit.external_players.imported",
  },
} as const;

type DeepValueOf<T> =
  T extends string
    ? T
    : T extends object
      ? { [K in keyof T]: DeepValueOf<T[K]> }[keyof T]
      : never;

export type RecruitEventName =
  DeepValueOf<typeof RECRUIT_EVENT_NAMES>;
