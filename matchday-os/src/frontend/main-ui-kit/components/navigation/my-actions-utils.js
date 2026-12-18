// Pure helpers for My Actions (kept free of UI Kit imports so they are unit-testable).

const CLOSED = ["done", "completed", "complete", "closed", "cancelled", "canceled", "approved", "rejected", "resolved", "archived", "declined"];
const PENDING = ["pending", "submitted", "requested", "draft", "proposed", "awaiting_approval", "open"];

// Every source is an EXISTING backend list. Rows keep the original
// record's status - My Actions never invents or copies statuses.
// `only: "pending"` restricts approval-style lists to undecided items.
// `go` targets the five consolidated destinations; the third element
// is the contextual view inside that destination's single section.
export const ACTION_SOURCES = [
  { id: "action-items", label: "Task", path: "/modules/communication-internal-collaboration/action-items", titleKeys: ["title"], dueKeys: ["dueOn"], ownerKeys: ["assigneeName"], access: "administration", go: ["home", "overview"] },
  { id: "matchweek-tasks", label: "Matchweek task", path: "/modules/fixture-matchweek-manager/matchweek-tasks", titleKeys: ["title"], dueKeys: ["dueAt"], access: "matchweek", go: ["matchday", "match-centre", "fixture-centre"] },
  { id: "checklist", label: "Matchday checklist", path: "/modules/matchday-operations-incident-centre/checklist-items", titleKeys: ["title"], dueKeys: ["dueAt"], ownerKeys: ["ownerName"], access: "club-operations", go: ["matchday", "match-centre", "fixture-centre"] },
  { id: "onboarding", label: "Player onboarding", path: "/modules/squad-player-coordination/onboarding-tasks", titleKeys: ["title"], dueKeys: ["dueOn"], access: "squad", go: ["squad", "squad", "profiles"] },
  { id: "dependencies", label: "Dependency", path: "/modules/cross-department-dependency-engine/dependencies", titleKeys: ["title"], dueKeys: ["dueAt", "dueOn"], access: "management", go: ["admin", "management"] },
  { id: "ai-actions", label: "AI-proposed", path: "/modules/ai-manager-automation/proposed-actions", titleKeys: ["title"], dueKeys: [], access: "intelligence", only: "pending", go: ["admin", "intelligence"] },
  { id: "recruit-approvals", label: "Recruitment approval", path: "/modules/recruitment-scouting-talent-identification/approvals", titleKeys: ["title"], dueKeys: [], access: "recruitment", only: "pending", go: ["recruitment", "pipeline", "approvals"] },
  { id: "purchase", label: "Purchase approval", path: "/modules/finance-budgets-club-expenditure/purchase-requests", titleKeys: ["title"], dueKeys: [], access: "finance", only: "pending", go: ["admin", "finance"] },
  { id: "clearance", label: "Medical clearance request", path: "/modules/medical-performance-coordination/clearance-requests", titleKeys: ["playerName", "requestType"], dueKeys: [], access: "medical", only: "pending", go: ["squad", "squad", "medical"] },
  { id: "leave", label: "Leave approval", path: "/modules/staff-management-human-resources/leave-requests", titleKeys: ["staffName"], dueKeys: ["startsOn"], access: "people-academy", only: "pending", go: ["admin", "people"] },
];

const first = (item, keys = []) => {
  for (const key of keys) if (item?.[key]) return item[key];
  return "";
};

// Records may carry a link back to the Jira work item they were
// raised from. Surfaced as a badge only - My Actions never invents
// issue keys or statuses that are not on the record.
const JIRA_KEY_FIELDS = ["jiraIssueKey", "jiraKey", "issueKey", "jiraIssue"];

export function jiraKeyOf(item) {
  const value = first(item, JIRA_KEY_FIELDS);
  const text = String(value || "").trim();
  return /^[A-Z][A-Z0-9]+-\d+$/.test(text) ? text : "";
}

export function toActionRows(source, items, now = Date.now()) {
  return (items || [])
    .filter((item) => {
      const status = String(item.status || "").toLowerCase();
      if (source.only === "pending") return PENDING.includes(status);
      return !CLOSED.includes(status);
    })
    .map((item) => {
      const due = first(item, source.dueKeys);
      const dueMs = due ? Date.parse(due) : NaN;
      return {
        key: `${source.id}-${item.id}`,
        source,
        id: item.id,
        title: String(first(item, source.titleKeys) || "Untitled").slice(0, 90),
        owner: first(item, source.ownerKeys),
        due,
        status: item.status,
        jiraKey: jiraKeyOf(item),
        overdue: Number.isFinite(dueMs) && dueMs < now,
        dueMs: Number.isFinite(dueMs) ? dueMs : Infinity,
      };
    });
}
