import { requestJira, view } from "@forge/bridge";

import { toJiraRows } from "./jira-actions-utils";

// JQL for the signed-in user's own unresolved work items. requestJira
// runs as the user, so Jira's own browse permissions apply - a user
// without Jira access simply gets an error and no rows are shown.
const JIRA_JQL =
  "assignee = currentUser() AND resolution = Unresolved";

/**
 * Fetches Jira work items plus the site URL used to build browse
 * links. `issueKeys` (already validated against the strict
 * PROJ-123 pattern by jiraKeyOf) additionally pulls the specific
 * issues that MATCHDAY OS records link to, so those records can be
 * enriched with Jira's authoritative status/assignee even when the
 * issue is assigned to someone else or already resolved. Returns
 * { rows, siteUrl } or throws; callers treat any failure as
 * "Jira not authorised/unavailable".
 */
export async function fetchJiraWorkItems({ maxResults = 15, issueKeys = [] } = {}) {
  const context = await view.getContext().catch(() => null);
  const siteUrl = context?.siteUrl || "";

  const keys = (issueKeys || [])
    .map((key) => String(key || "").trim())
    .filter((key) => /^[A-Z][A-Z0-9]+-\d+$/.test(key));
  const jql = keys.length
    ? `(${JIRA_JQL}) OR (key in (${keys.join(", ")})) ORDER BY updated DESC`
    : `${JIRA_JQL} ORDER BY updated DESC`;

  const response = await requestJira("/rest/api/3/search/jql", {
    method: "POST",
    headers: {
      accept: "application/json",
      "content-type": "application/json",
    },
    body: JSON.stringify({
      jql,
      maxResults,
      fields: ["summary", "status", "assignee", "duedate"],
    }),
  });
  if (!response || !response.ok) {
    throw new Error(`Jira search failed (${response?.status ?? "no response"})`);
  }
  const data = await response.json();
  const issues = Array.isArray(data?.issues) ? data.issues : [];
  return { rows: toJiraRows(issues, siteUrl), siteUrl };
}
