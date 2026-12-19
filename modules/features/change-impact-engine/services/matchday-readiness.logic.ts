/**
 * Pure readiness summaries used by the Rovo actions and MCP tools.
 *
 * `summarizeReadiness` stays scoped to change-driven operational
 * ACTIONS. `summarizeMatchweekTasks`, `summarizeSignoffs` and
 * `computeOperationalReadiness` add the matchweek tasks and
 * departmental sign-offs that Fixture Centre uses, so the agent can
 * report the same readiness picture staff see in the UI.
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

export interface MatchweekTaskInput {
  id: string;
  title: string;
  status: string;
  department_id?: string | null;
  due_at?: string | Date | null;
}

export interface MatchweekSignoffInput {
  department: string;
  status: string;
  notes?: string | null;
  decided_at?: string | Date | null;
}

const CLOSED_TASK = new Set(["done", "completed", "cancelled"]);
const BLOCKED_TASK = new Set(["blocked"]);

const iso = (v: string | Date | null | undefined) =>
  v === null || v === undefined
    ? null
    : v instanceof Date
      ? v.toISOString()
      : String(v);

function isOverdue(dueAt: string | Date | null | undefined, nowMs: number) {
  if (!dueAt) return false;
  const ms = new Date(iso(dueAt)!).getTime();
  return !Number.isNaN(ms) && ms < nowMs;
}

/** Matchweek preparation tasks, mirroring FixtureCentre's counts. */
export function summarizeMatchweekTasks(
  tasks: MatchweekTaskInput[],
  now = new Date(),
) {
  const nowMs = now.getTime();
  const counts = { open: 0, blocked: 0, done: 0, other: 0 };
  const blockers: Array<{
    taskId: string;
    title: string;
    departmentId: string | null;
    status: string;
    dueAt: string | null;
    overdue: boolean;
  }> = [];

  for (const task of tasks) {
    const status = String(task.status || "").toLowerCase();
    if (status === "open") counts.open += 1;
    else if (BLOCKED_TASK.has(status)) counts.blocked += 1;
    else if (CLOSED_TASK.has(status)) counts.done += 1;
    else counts.other += 1;

    if (CLOSED_TASK.has(status)) continue;
    const dueAt = iso(task.due_at);
    const overdue = isOverdue(task.due_at, nowMs);
    blockers.push({
      taskId: task.id,
      title: task.title,
      departmentId: task.department_id ?? null,
      status,
      dueAt: dueAt ? day(dueAt) : null,
      overdue,
    });
  }

  blockers.sort(
    (a, b) =>
      Number(b.overdue) - Number(a.overdue) ||
      (a.dueAt ?? "9999").localeCompare(b.dueAt ?? "9999"),
  );

  const outstanding = counts.open + counts.blocked + counts.other;
  return {
    total: tasks.length,
    open: counts.open,
    blocked: counts.blocked,
    done: counts.done,
    outstanding,
    overdue: blockers.filter((b) => b.overdue).length,
    blockers,
  };
}

/** Departmental sign-offs for a matchweek. Missing rows are pending. */
export function summarizeSignoffs(
  rows: MatchweekSignoffInput[],
  requiredDepartments: readonly string[],
) {
  const byDepartment = new Map(rows.map((row) => [row.department, row]));
  const departments = requiredDepartments.map((department) => {
    const row = byDepartment.get(department);
    const status = row?.status ?? "pending";
    return {
      department,
      status,
      recorded: Boolean(row),
      notes: row?.notes ?? null,
      decidedAt: iso(row?.decided_at),
    };
  });

  const byStatus = (status: string) =>
    departments.filter((d) => d.status === status).map((d) => d.department);
  const signedDepartments = byStatus("signed");
  const pendingDepartments = byStatus("pending");
  const declinedDepartments = byStatus("declined");
  const unsignedDepartments = departments
    .filter((d) => d.status !== "signed")
    .map((d) => d.department);

  return {
    required: requiredDepartments.length,
    signed: signedDepartments.length,
    pending: pendingDepartments.length,
    declined: declinedDepartments.length,
    unsigned: unsignedDepartments.length,
    signedDepartments,
    pendingDepartments,
    declinedDepartments,
    unsignedDepartments,
    departments,
  };
}

export interface OperationalReadinessInput {
  hasMatchweek: boolean;
  tasks: ReturnType<typeof summarizeMatchweekTasks>;
  signOffs: ReturnType<typeof summarizeSignoffs>;
  actions: ReturnType<typeof summarizeReadiness>;
}

/**
 * Overall label matching FixtureCentre's computeFixtureReadiness:
 * At risk beats everything, then Plan required, then Ready only
 * when every work item is closed AND every required department has
 * signed off.
 */
export function computeOperationalReadiness(input: OperationalReadinessInput) {
  const { tasks, signOffs, actions } = input;
  const totalPlans = Object.values(actions.counts).reduce(
    (sum, count) => sum + count,
    0,
  );
  const hasOperationalPlan =
    input.hasMatchweek || tasks.total > 0 || totalPlans > 0;
  const hasWorkItems = tasks.total > 0 || totalPlans > 0;
  const blockedCount = tasks.blocked + (actions.counts.waiting ?? 0);
  const overdueCount = tasks.overdue + actions.overdue;
  const declinedSignoffs = signOffs.declined;
  const unsignedSignoffs = signOffs.unsigned;
  const incompleteCount = tasks.outstanding + actions.outstanding;

  let label: "At risk" | "Plan required" | "Ready" | "In progress";
  let appearance: "danger" | "warning" | "success" | "inprogress";
  if (blockedCount > 0 || overdueCount > 0 || declinedSignoffs > 0) {
    label = "At risk";
    appearance = "danger";
  } else if (!hasOperationalPlan) {
    label = "Plan required";
    appearance = "warning";
  } else if (
    hasWorkItems &&
    incompleteCount === 0 &&
    unsignedSignoffs === 0
  ) {
    label = "Ready";
    appearance = "success";
  } else {
    label = "In progress";
    appearance = "inprogress";
  }

  const reasons: string[] = [];
  if (tasks.outstanding > 0) {
    reasons.push(`${tasks.outstanding} matchweek task(s) still open`);
  }
  if (tasks.overdue > 0) {
    reasons.push(`${tasks.overdue} matchweek task(s) overdue`);
  }
  if (tasks.blocked > 0) {
    reasons.push(`${tasks.blocked} matchweek task(s) blocked`);
  }
  if (actions.outstanding > 0) {
    reasons.push(
      `${actions.outstanding} change-driven action(s) outstanding`,
    );
  }
  if (actions.overdue > 0) {
    reasons.push(`${actions.overdue} change-driven action(s) overdue`);
  }
  if (signOffs.pendingDepartments.length > 0) {
    reasons.push(
      `departments still need sign-off: ${signOffs.pendingDepartments.join(", ")}`,
    );
  }
  if (signOffs.declinedDepartments.length > 0) {
    reasons.push(
      `departments declined sign-off: ${signOffs.declinedDepartments.join(", ")}`,
    );
  }
  if (label === "Ready") {
    reasons.push("all required departments have signed off");
  }

  return {
    label,
    appearance,
    reasons,
    counts: {
      blocked: blockedCount,
      overdue: overdueCount,
      incomplete: incompleteCount,
      unsignedSignOffs: unsignedSignoffs,
      declinedSignOffs: declinedSignoffs,
    },
  };
}
