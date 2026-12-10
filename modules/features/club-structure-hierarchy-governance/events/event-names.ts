export const GOV_EVENT_NAMES = {
  boardReports: {
    created: "gov.board_reports.created",
    updated: "gov.board_reports.updated",
    draft: "gov.board_reports.draft",
    final: "gov.board_reports.final",
  },
  decisionRights: {
    created: "gov.decision_rights.created",
    updated: "gov.decision_rights.updated",
  },
  delegations: {
    created: "gov.delegations.created",
    updated: "gov.delegations.updated",
    active: "gov.delegations.active",
    expired: "gov.delegations.expired",
    revoked: "gov.delegations.revoked",
  },
  governanceCalendar: {
    created: "gov.governance_calendar.created",
    updated: "gov.governance_calendar.updated",
    upcoming: "gov.governance_calendar.upcoming",
    done: "gov.governance_calendar.done",
    overdue: "gov.governance_calendar.overdue",
  },
  orgChanges: {
    created: "gov.org_changes.created",
    updated: "gov.org_changes.updated",
  },
  organisationUnits: {
    created: "gov.organisation_units.created",
    updated: "gov.organisation_units.updated",
    active: "gov.organisation_units.active",
    archived: "gov.organisation_units.archived",
  },
  policies: {
    created: "gov.policies.created",
    updated: "gov.policies.updated",
    draft: "gov.policies.draft",
    active: "gov.policies.active",
    retired: "gov.policies.retired",
  },
  raciAssignments: {
    created: "gov.raci_assignments.created",
    updated: "gov.raci_assignments.updated",
  },
  roleAssignments: {
    created: "gov.role_assignments.created",
    updated: "gov.role_assignments.updated",
    active: "gov.role_assignments.active",
    ended: "gov.role_assignments.ended",
  },
  roles: {
    created: "gov.roles.created",
    updated: "gov.roles.updated",
    active: "gov.roles.active",
    retired: "gov.roles.retired",
  },
} as const;

type DeepValueOf<T> =
  T extends string
    ? T
    : T extends object
      ? { [K in keyof T]: DeepValueOf<T[K]> }[keyof T]
      : never;

export type GovEventName =
  DeepValueOf<typeof GOV_EVENT_NAMES>;
