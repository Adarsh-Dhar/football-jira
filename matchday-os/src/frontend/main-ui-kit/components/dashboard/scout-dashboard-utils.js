// Pure aggregation helpers for the SCOUT DESK Dashboard. Kept free of
// React/Forge imports so they are unit-testable.

const PLAYER_STAGES = ["discovered", "monitoring", "shortlisted", "signed", "rejected"];

function dayOf(value) {
  const text = String(value || "");
  return /^\d{4}-\d{2}-\d{2}/.test(text) ? text.slice(0, 10) : "";
}

function count(items, predicate) {
  return items.reduce((n, item) => (predicate(item) ? n + 1 : n), 0);
}

const statusOf = (item) => String(item?.status || "").toLowerCase();

/** Today as YYYY-MM-DD (UTC), injectable for tests. */
export function todayIso(now = new Date()) {
  return now.toISOString().slice(0, 10);
}

/**
 * Summarise the scouting department from the four recruitment lists.
 * Every list defaults to empty so a failed source degrades to zeros.
 */
export function summariseScouting({
  targets = [],
  assignments = [],
  reports = [],
  shortlists = [],
  today = todayIso(),
} = {}) {
  const byStage = Object.fromEntries(PLAYER_STAGES.map((stage) => [stage, 0]));
  for (const target of targets) {
    const status = statusOf(target);
    byStage[PLAYER_STAGES.includes(status) ? status : "discovered"] += 1;
  }

  const open = assignments.filter((a) => statusOf(a) === "assigned");
  const overdue = open.filter((a) => dayOf(a.dueOn) && dayOf(a.dueOn) < today);
  const upcoming = open
    .filter((a) => dayOf(a.dueOn) && dayOf(a.dueOn) >= today)
    .sort((a, b) => dayOf(a.dueOn).localeCompare(dayOf(b.dueOn)))
    .slice(0, 5);

  return {
    players: { total: targets.length, byStage },
    assignments: {
      total: assignments.length,
      assigned: open.length,
      completed: count(assignments, (a) => statusOf(a) === "completed"),
      cancelled: count(assignments, (a) => statusOf(a) === "cancelled"),
      overdue: overdue.length,
      upcoming,
    },
    reports: {
      total: reports.length,
      draft: count(reports, (r) => statusOf(r) === "draft"),
      submitted: count(reports, (r) => statusOf(r) === "submitted"),
    },
    shortlists: {
      total: shortlists.length,
      open: count(shortlists, (s) => statusOf(s) !== "closed"),
    },
  };
}
