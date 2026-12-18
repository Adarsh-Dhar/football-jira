// Pure helpers for My Actions (kept free of UI Kit imports so they are unit-testable).

const CLOSED = ["done", "completed", "complete", "closed", "cancelled", "canceled", "approved", "rejected", "resolved", "archived", "declined"];
const PENDING = ["pending", "submitted", "requested", "draft", "proposed", "awaiting_approval", "open"];

// Every source is an EXISTING backend list, narrowed to matchday
// work only: MATCHDAY CONTROL is a matchweek readiness tool, so the
// Action Queue shows fixture prep, matchday checklist items and
// fixture-change action plans - nothing else. Rows keep the
// original record's status - the queue never invents or copies
// statuses. `go` targets the two operational destinations; the
// third element is the contextual view inside that destination's
// single section.
export const ACTION_SOURCES = [
  {
    id: "matchweek-tasks",
    label: "Matchweek task",
    path: "/modules/fixture-matchweek-manager/matchweek-tasks",
    titleKeys: ["title"],
    dueKeys: ["dueAt"],
    access: "matchweek",
    go: ["matches", "fixtures", "fixture-centre"],
  },
  {
    id: "checklist",
    label: "Matchday checklist",
    path: "/modules/matchday-operations-incident-centre/checklist-items",
    titleKeys: ["title"],
    dueKeys: ["dueAt"],
    ownerKeys: ["ownerName"],
    access: "club-operations",
    go: ["matches", "fixtures", "fixture-centre"],
  },
  {
    id: "change-action-plans",
    label: "Fixture change action",
    path: "/modules/change-impact-engine/action-plans?sourceModule=fixture-matchweek-manager",
    titleKeys: ["title"],
    dueKeys: ["dueOn"],
    access: "matchweek",
    go: ["matches", "fixtures", "fixture-centre"],
  },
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
