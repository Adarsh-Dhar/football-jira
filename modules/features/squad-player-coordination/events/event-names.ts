export const SQUAD_EVENT_NAMES = {
  players: {
    created: "squad.player.created",
    updated: "squad.player.updated",
    statusChanged: "squad.player.status_changed",
    loanStarted: "squad.player.loan_started",
    returned: "squad.player.returned",
  },
  squads: {
    created: "squad.squad.created",
    updated: "squad.squad.updated",
    archived: "squad.squad.archived",
  },
  memberships: {
    joined: "squad.membership.joined",
    ended: "squad.membership.ended",
    updated: "squad.membership.updated",
  },
  availability: {
    recorded: "squad.availability.recorded",
    superseded: "squad.availability.superseded",
    updated: "squad.availability.updated",
  },
  selections: {
    proposed: "squad.selection.proposed",
    confirmed: "squad.selection.confirmed",
    rejected: "squad.selection.rejected",
    updated: "squad.selection.updated",
    flagged: "squad.selection.flagged",
  },
  onboardingTasks: {
    created: "squad.onboarding_task.created",
    statusChanged: "squad.onboarding_task.status_changed",
    updated: "squad.onboarding_task.updated",
  },
  calendars: {
    created: "squad.calendar.created",
    updated: "squad.calendar.updated",
  },
  emergencyContacts: {
    created: "squad.emergency_contact.created",
    updated: "squad.emergency_contact.updated",
  },
} as const;

type DeepValueOf<T> =
  T extends string
    ? T
    : T extends object
      ? { [K in keyof T]: DeepValueOf<T[K]> }[keyof T]
      : never;

export type SquadEventName =
  DeepValueOf<typeof SQUAD_EVENT_NAMES>;
