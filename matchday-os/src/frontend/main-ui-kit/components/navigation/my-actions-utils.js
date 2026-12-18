// Pure helpers for My Actions (kept free of UI Kit imports so they are unit-testable).

const CLOSED = ["done", "completed", "complete", "closed", "cancelled", "canceled", "approved", "rejected", "resolved", "archived", "declined"];
const PENDING = ["pending", "submitted", "requested", "draft", "proposed", "awaiting_approval", "open"];

// Every source is an EXISTING backend list. Rows keep the original
// record's status - My Actions never invents or copies statuses.
// `only: "pending"` restricts approval-style lists to undecided items.
export const ACTION_SOURCES = [
  { id: "action-items", label: "Task", path: "/modules/communication-internal-collaboration/action-items", titleKeys: ["title"], dueKeys: ["dueOn"], ownerKeys: ["assigneeName"], access: "administration", go: ["club-office", "administration"] },
  { id: "matchweek-tasks", label: "Matchweek task", path: "/modules/fixture-matchweek-manager/matchweek-tasks", titleKeys: ["title"], dueKeys: ["dueAt"], access: "matchweek", go: ["first-team", "matchweek", "matchweek"] },
  { id: "checklist", label: "Matchday checklist", path: "/modules/matchday-operations-incident-centre/checklist-items", titleKeys: ["title"], dueKeys: ["dueAt"], ownerKeys: ["ownerName"], access: "club-operations", go: ["club-operations", "matchday"] },
  { id: "onboarding", label: "Player onboarding", path: "/modules/squad-player-coordination/onboarding-tasks", titleKeys: ["title"], dueKeys: ["dueOn"], access: "squad", go: ["first-team", "squad", "squad"] },
  { id: "dependencies", label: "Dependency", path: "/modules/cross-department-dependency-engine/dependencies", titleKeys: ["title"], dueKeys: ["dueAt", "dueOn"], access: "management", go: ["overview", "management"] },
  { id: "ai-actions", label: "AI-proposed", path: "/modules/ai-manager-automation/proposed-actions", titleKeys: ["title"], dueKeys: [], access: "intelligence", only: "pending", go: ["overview", "intelligence"] },
  { id: "recruit-approvals", label: "Recruitment approval", path: "/modules/recruitment-scouting-talent-identification/approvals", titleKeys: ["title"], dueKeys: [], access: "recruitment", only: "pending", go: ["recruitment", "approvals"] },
  { id: "purchase", label: "Purchase approval", path: "/modules/finance-budgets-club-expenditure/purchase-requests", titleKeys: ["title"], dueKeys: [], access: "finance", only: "pending", go: ["club-office", "finance"] },
  { id: "clearance", label: "Medical clearance request", path: "/modules/medical-performance-coordination/clearance-requests", titleKeys: ["playerName", "requestType"], dueKeys: [], access: "medical", only: "pending", go: ["players", "medical"] },
  { id: "leave", label: "Leave approval", path: "/modules/staff-management-human-resources/leave-requests", titleKeys: ["staffName"], dueKeys: ["startsOn"], access: "people-academy", only: "pending", go: ["club-office", "people"] },
];

const first = (item, keys = []) => {
  for (const key of keys) if (item?.[key]) return item[key];
  return "";
};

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
        overdue: Number.isFinite(dueMs) && dueMs < now,
        dueMs: Number.isFinite(dueMs) ? dueMs : Infinity,
      };
    });
}
