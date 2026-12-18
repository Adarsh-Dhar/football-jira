import { requestJira, view } from "@forge/bridge";

import { toJiraRows } from "./jira-actions-utils";

// JQL for the signed-in user's own unresolved work items. requestJira
// runs as the user, so Jira's own browse permissions apply - a user
// without Jira access simply gets an error and no rows are shown.
const JIRA_JQL =
  "assignee = currentUser() AND resolution = Unresolved ORDER BY updated DESC";

/**
 * Fetches the current user's open Jira work items plus the site URL
 * used to build browse links. Returns { rows, siteUrl } or throws;
 * callers treat any failure as "Jira not authorised/unavailable".
 */
export async function fetchJiraWorkItems({ maxResults = 15 } = {}) {
  const context = await view.getContext().catch(() => null);
  const siteUrl = context?.siteUrl || "";

  const response = await requestJira("/rest/api/3/search/jql", {
    method: "POST",
    headers: {
      accept: "application/json",
      "content-type": "application/json",
    },
    body: JSON.stringify({
      jql: JIRA_JQL,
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
