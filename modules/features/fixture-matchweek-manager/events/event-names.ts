export const FIIXT_EVENT_NAMES = {
  competitions: {
    created: "fixt.competition.created",
    updated: "fixt.competition.updated",
    completed: "fixt.competition.completed",
  },
  fixtures: {
    created: "fixt.fixture.created",
    updated: "fixt.fixture.updated",
    scheduled: "fixt.fixture.scheduled",
    rescheduled: "fixt.fixture.rescheduled",
    kickoffChanged: "fixt.fixture.kickoff_changed",
    postponed: "fixt.fixture.postponed",
    reinstated: "fixt.fixture.reinstated",
    cancelled: "fixt.fixture.cancelled",
    played: "fixt.fixture.played",
  },
  matchweeks: {
    created: "fixt.matchweek.created",
    updated: "fixt.matchweek.updated",
    activated: "fixt.matchweek.activated",
    completed: "fixt.matchweek.completed",
  },
  matchweekTasks: {
    created: "fixt.matchweek_task.created",
    updated: "fixt.matchweek_task.updated",
    statusChanged: "fixt.matchweek_task.status_changed",
  },
  kickoffChanges: {
    proposed: "fixt.kickoff_change.proposed",
    updated: "fixt.kickoff_change.updated",
    confirmed: "fixt.kickoff_change.confirmed",
    rejected: "fixt.kickoff_change.rejected",
  },
  matchdaySquads: {
    selected: "fixt.matchday_squad.selected",
    updated: "fixt.matchday_squad.updated",
    approved: "fixt.matchday_squad.approved",
    rejected: "fixt.matchday_squad.rejected",
    sheetUpdated: "fixt.matchday_team_sheet.updated",
    sheetFinalised: "fixt.matchday_team_sheet.finalised",
  },
  matchReports: {
    created: "fixt.match_report.created",
    updated: "fixt.match_report.updated",
    finalised: "fixt.match_report.finalised",
  },
} as const;

type DeepValueOf<T> =
  T extends string
    ? T
    : T extends object
      ? { [K in keyof T]: DeepValueOf<T[K]> }[keyof T]
      : never;

export type FixtureEventName =
  DeepValueOf<typeof FIIXT_EVENT_NAMES>;
