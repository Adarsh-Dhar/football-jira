import type { Seed } from "./seed.types.ts";

interface ReferenceEntry {
  domain: string;
  key: string;
  label: string;
  sortOrder: number;
}

/**
 * Status/category reference data for every cmd_* domain.
 * Global rows use club_id NULL; club-scoped overrides can be
 * added per club by the seed context. Mirrors the domains the
 * services and report generator read from cmd_reference_data.
 */
const REFERENCE_DATA: readonly ReferenceEntry[] = [
  // Briefings
  { domain: "briefing_status", key: "draft", label: "Draft", sortOrder: 1 },
  { domain: "briefing_status", key: "published", label: "Published", sortOrder: 2 },
  { domain: "briefing_status", key: "archived", label: "Archived", sortOrder: 3 },
  { domain: "briefing_audience_role", key: "manager", label: "Manager", sortOrder: 1 },
  { domain: "briefing_audience_role", key: "head_coach", label: "Head coach", sortOrder: 2 },
  { domain: "briefing_audience_role", key: "sporting_director", label: "Sporting director", sortOrder: 3 },
  { domain: "briefing_audience_role", key: "all_staff", label: "All staff", sortOrder: 4 },

  // Calendar events
  { domain: "calendar_event_status", key: "scheduled", label: "Scheduled", sortOrder: 1 },
  { domain: "calendar_event_status", key: "completed", label: "Completed", sortOrder: 2 },
  { domain: "calendar_event_status", key: "cancelled", label: "Cancelled", sortOrder: 3 },
  { domain: "calendar_event_type", key: "meeting", label: "Meeting", sortOrder: 1 },
  { domain: "calendar_event_type", key: "deadline", label: "Deadline", sortOrder: 2 },
  { domain: "calendar_event_type", key: "reminder", label: "Reminder", sortOrder: 3 },
  { domain: "calendar_event_type", key: "event", label: "Event", sortOrder: 4 },

  // Notifications
  { domain: "notification_status", key: "unread", label: "Unread", sortOrder: 1 },
  { domain: "notification_status", key: "read", label: "Read", sortOrder: 2 },
  { domain: "notification_status", key: "dismissed", label: "Dismissed", sortOrder: 3 },
  { domain: "notification_severity", key: "info", label: "Info", sortOrder: 1 },
  { domain: "notification_severity", key: "warning", label: "Warning", sortOrder: 2 },
  { domain: "notification_severity", key: "critical", label: "Critical", sortOrder: 3 },
  { domain: "notification_type", key: "info", label: "Information", sortOrder: 1 },
  { domain: "notification_type", key: "alert", label: "Alert", sortOrder: 2 },
  { domain: "notification_type", key: "action_required", label: "Action required", sortOrder: 3 },

  // KPIs
  { domain: "kpi_status", key: "active", label: "Active", sortOrder: 1 },
  { domain: "kpi_status", key: "archived", label: "Archived", sortOrder: 2 },
  { domain: "kpi_period", key: "daily", label: "Daily", sortOrder: 1 },
  { domain: "kpi_period", key: "weekly", label: "Weekly", sortOrder: 2 },
  { domain: "kpi_period", key: "monthly", label: "Monthly", sortOrder: 3 },
  { domain: "kpi_period", key: "season", label: "Season", sortOrder: 4 },
  { domain: "kpi_category", key: "performance", label: "Performance", sortOrder: 1 },
  { domain: "kpi_category", key: "operations", label: "Operations", sortOrder: 2 },
  { domain: "kpi_category", key: "finance", label: "Finance", sortOrder: 3 },
  { domain: "kpi_category", key: "compliance", label: "Compliance", sortOrder: 4 },

  // Widgets
  { domain: "widget_type", key: "kpi_summary", label: "KPI summary", sortOrder: 1 },
  { domain: "widget_type", key: "fixture_list", label: "Fixture list", sortOrder: 2 },
  { domain: "widget_type", key: "notification_feed", label: "Notification feed", sortOrder: 3 },
  { domain: "widget_type", key: "report_snapshot", label: "Report snapshot", sortOrder: 4 },
  { domain: "widget_status", key: "active", label: "Active", sortOrder: 1 },
  { domain: "widget_status", key: "disabled", label: "Disabled", sortOrder: 2 },

  // Reports
  { domain: "report_type", key: "overview", label: "Overview", sortOrder: 1 },
  { domain: "report_type", key: "briefings", label: "Briefings", sortOrder: 2 },
  { domain: "report_type", key: "calendar-events", label: "Calendar events", sortOrder: 3 },
  { domain: "report_type", key: "notifications", label: "Notifications", sortOrder: 4 },
  { domain: "report_type", key: "kpis", label: "KPIs", sortOrder: 5 },
  { domain: "report_type", key: "widgets", label: "Widgets", sortOrder: 6 },
  { domain: "report_status", key: "requested", label: "Requested", sortOrder: 1 },
  { domain: "report_status", key: "generated", label: "Generated", sortOrder: 2 },
  { domain: "report_status", key: "failed", label: "Failed", sortOrder: 3 },
];

export const seed: Seed = {
  id: "cmd-reference-data",
  name: "Command centre reference data",
  statements: REFERENCE_DATA.map((entry) => ({
    text: `INSERT INTO cmd_reference_data
             (club_id, domain, key, label, sort_order)
           VALUES (NULL, $1, $2, $3, $4)
           ON CONFLICT DO NOTHING`,
    params: [entry.domain, entry.key, entry.label, entry.sortOrder],
  })),
};
