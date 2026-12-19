// Pure helpers for surfacing real Jira work items in My Actions.
// Kept free of @forge/bridge imports so it stays unit-testable; the
// bridge calls live in jira-actions.js.

/**
 * Maps Jira `/rest/api/3/search/jql` issues into action-row shape.
 * Only fields the API actually returned are used - nothing is
 * invented. `siteUrl` (from view.getContext()) builds browse links.
 */
export function toJiraRows(issues, siteUrl = "") {
  return (issues || [])
    .map((issue) => {
      const fields = issue?.fields || {};
      const key = String(issue?.key || "").trim();
      if (!key) return null;
      return {
        key: `jira-${key}`,
        jiraKey: key,
        title: String(fields.summary || key).slice(0, 90),
        owner: fields.assignee?.displayName || "",
        due: fields.duedate || "",
        status: fields.status?.name || "",
        url: siteUrl ? `${siteUrl.replace(/\/$/, "")}/browse/${key}` : "",
      };
    })
    .filter(Boolean)
    .sort((a, b) => String(a.due || "9999").localeCompare(String(b.due || "9999")));
}

/**
 * Drops Jira issues already represented by an internal MATCHDAY CONTROL
 * row (matched on the record's jiraKey/jiraIssueKey field) so the
 * same piece of work never appears twice.
 */
export function dedupeAgainstInternal(jiraRows, internalRows) {
  const linked = new Set(
    (internalRows || []).map((row) => row.jiraKey).filter(Boolean),
  );
  return (jiraRows || []).filter((row) => !linked.has(row.jiraKey));
}

/**
 * Enriches internal action rows whose `jiraKey` resolved in Jira with
 * the authoritative assignee, due date and browse URL. The Jira
 * status is exposed separately as `jira.status` so the row can show
 * both the MATCHDAY record's own workflow state and the work item's
 * Jira state. Rows without a Jira match are returned unchanged.
 */
export function enrichActionRows(rows, jiraRows, now = Date.now()) {
  const byKey = new Map(
    (jiraRows || []).filter((r) => r?.jiraKey).map((r) => [r.jiraKey, r]),
  );
  return (rows || []).map((row) => {
    const jira = row.jiraKey ? byKey.get(row.jiraKey) : null;
    if (!jira) return row;
    const due = jira.due || row.due;
    const dueMs = due ? Date.parse(due) : NaN;
    return {
      ...row,
      jira: {
        owner: jira.owner || "",
        due: jira.due || "",
        status: jira.status || "",
        url: jira.url || "",
      },
      owner: jira.owner || row.owner,
      due,
      dueMs: Number.isFinite(dueMs) ? dueMs : Infinity,
      overdue: Number.isFinite(dueMs) ? dueMs < now : row.overdue,
      url: jira.url || "",
    };
  });
}
