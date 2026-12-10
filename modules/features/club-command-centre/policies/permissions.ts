export const Permission = {
  BriefingsRead: "cmd.briefings.read",
  BriefingsManage: "cmd.briefings.manage",
  CalendarEventsRead: "cmd.calendar-events.read",
  CalendarEventsManage: "cmd.calendar-events.manage",
  NotificationsRead: "cmd.notifications.read",
  NotificationsManage: "cmd.notifications.manage",
  KpisRead: "cmd.kpis.read",
  KpisManage: "cmd.kpis.manage",
  WidgetsRead: "cmd.widgets.read",
  WidgetsManage: "cmd.widgets.manage",
  ReportsRead: "cmd.reports.read",
  ReportsManage: "cmd.reports.manage",
} as const;

export type Permission =
  (typeof Permission)[keyof typeof Permission];

export const CMD_PERMISSIONS: readonly string[] =
  Object.values(Permission);
