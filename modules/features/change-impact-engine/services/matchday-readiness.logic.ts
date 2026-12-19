/**
 * Pure readiness summary used by the Rovo actions and MCP tools.
 *
 * Scope is deliberately explicit: this reflects change-driven
 * operational ACTIONS only. Department sign-offs and the full
 * readiness score are computed in the app UI today, so callers
 * receive signOffsIncluded:false and must not claim a fixture is
 * "ready" from this alone.
 */
export interface ReadinessPlan {
  id: string;
  title: string;
  status: string;
  department_key: string | null;
  due_on: string | Date | null;
  jira_issue_key: string | null;
  jira_status: string | null;
}

const OPEN = new Set(["open", "in_progress", "waiting"]);
const day = (v: string | Date | null) =>
  v ? (v instanceof Date ? v.toISOString() : String(v)).slice(0, 10) : null;

export function summarizeReadiness(plans: ReadinessPlan[], today: string) {
  const counts = { open: 0, in_progress: 0, waiting: 0, done: 0, cancelled: 0 };
  const blockers: Array<{
    actionPlanId: string; title: string; department: string | null;
    status: string; dueOn: string | null; overdue: boolean;
    jiraIssueKey: string | null; jiraStatus: string | null;
  }> = [];
  const departments = new Map<string, { total: number; outstanding: number; overdue: number }>();

  for (const p of plans) {
    if (p.status in counts) counts[p.status as keyof typeof counts] += 1;
    const dept = p.department_key ?? "unassigned";
    const d = departments.get(dept) ?? { total: 0, outstanding: 0, overdue: 0 };
    if (p.status !== "cancelled") d.total += 1;
    if (OPEN.has(p.status)) {
      const due = day(p.due_on);
      const overdue = due !== null && due < today;
      d.outstanding += 1;
      if (overdue) d.overdue += 1;
      blockers.push({
        actionPlanId: p.id, title: p.title, department: p.department_key,
        status: p.status, dueOn: due, overdue,
        jiraIssueKey: p.jira_issue_key, jiraStatus: p.jira_status,
      });
    }
    departments.set(dept, d);
  }

  blockers.sort(
    (a, b) =>
      Number(b.overdue) - Number(a.overdue) ||
      (a.dueOn ?? "9999").localeCompare(b.dueOn ?? "9999"),
  );
  const outstanding = blockers.length;
  return {
    asOf: today,
    signOffsIncluded: false,
    actionsCleared: outstanding === 0,
    outstanding,
    overdue: blockers.filter((b) => b.overdue).length,
    counts,
    blockers,
    departments: [...departments.entries()].map(([department, v]) => ({
      department, ...v, actionsCleared: v.outstanding === 0,
    })),
  };
}
