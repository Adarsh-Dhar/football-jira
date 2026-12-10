/**
 * Stable event names for the club-command-centre module.
 * Names are part of the cross-module contract - never reuse
 * or rename an existing name.
 */
export const CMD_EVENT_NAMES = {
  briefings: {
    created: "cmd.briefing.created",
    updated: "cmd.briefing.updated",
    published: "cmd.briefing.published",
    archived: "cmd.briefing.archived",
  },
  calendarEvents: {
    created: "cmd.calendar_event.created",
    updated: "cmd.calendar_event.updated",
    completed: "cmd.calendar_event.completed",
    cancelled: "cmd.calendar_event.cancelled",
  },
  notifications: {
    created: "cmd.notification.created",
    updated: "cmd.notification.updated",
    read: "cmd.notification.read",
    dismissed: "cmd.notification.dismissed",
  },
  kpis: {
    created: "cmd.kpi.created",
    updated: "cmd.kpi.updated",
    archived: "cmd.kpi.archived",
    targetReached: "cmd.kpi.target_reached",
  },
  widgets: {
    created: "cmd.widget.created",
    updated: "cmd.widget.updated",
    enabled: "cmd.widget.enabled",
    disabled: "cmd.widget.disabled",
  },
  reports: {
    requested: "cmd.report.requested",
    generated: "cmd.report.generated",
    failed: "cmd.report.failed",
    updated: "cmd.report.updated",
  },
} as const;

type DeepValueOf<T> =
  T extends string
    ? T
    : T extends object
      ? { [K in keyof T]: DeepValueOf<T[K]> }[keyof T]
      : never;

export type CommandCentreEventName =
  DeepValueOf<typeof CMD_EVENT_NAMES>;
