// Orchestration helpers for the Changes-tab approval flow. Network
// access is injected so every branch is unit-testable without Forge.

const JIRA_API = "/modules/change-impact-engine/jira";
const sleepDefault = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Looks up the Atlassian account mapped to a department. Never
 * throws: approval must not be blocked by a missing mapping, but the
 * outcome is always reported so the UI can warn the approver.
 * Returns { accountId?, warning? }.
 */
export async function resolveAssignee(apiRequest, departmentKey, departmentName) {
  try {
    const map = await apiRequest(`${JIRA_API}/staff-map`);
    const hit = (map?.data || []).find((m) => m.departmentKey === departmentKey);
    if (hit?.atlassianAccountId) return { accountId: hit.atlassianAccountId };
    return {
      warning: `No Jira assignee is mapped for ${departmentName || departmentKey || "this department"}; the issue will be created unassigned. An administrator can map it in Configuration.`,
    };
  } catch (err) {
    return {
      warning: `The staff-to-Jira mapping could not be loaded (${err?.message || "unknown error"}); the issue will be created unassigned.`,
    };
  }
}

/**
 * Finds-or-creates the ONE coordination issue for a change event.
 * Uses the server-side reservation so parallel approvers cannot each
 * create one. Throws when the coordination issue cannot be obtained -
 * the caller decides whether to retry or continue without a link.
 * Returns { key, warning? }.
 */
export async function resolveCoordination({
  apiRequest,
  ensureIssue,
  changeEvent,
  sleep = sleepDefault,
  attempts = 6,
  waitMs = 1500,
}) {
  if (!changeEvent?.id) return { key: undefined };
  if (changeEvent.jiraCoordinationKey) return { key: changeEvent.jiraCoordinationKey };
  const base = `${JIRA_API}/change-events/${encodeURIComponent(changeEvent.id)}/coordination`;

  for (let i = 0; i < attempts; i += 1) {
    const begin = (await apiRequest(`${base}/begin`, { method: "POST" }))?.data || {};
    if (begin.key) return { key: begin.key };
    if (begin.token) {
      try {
        const issue = await ensureIssue();
        const linked = (
          await apiRequest(base, {
            method: "POST",
            body: { issueKey: issue.key, token: begin.token },
          })
        )?.data || {};
        return {
          key: linked.jiraCoordinationKey || issue.key,
          warning: linked.duplicateCreated
            ? `A second coordination issue (${issue.key}) was created by a concurrent approval; the change uses ${linked.jiraCoordinationKey}. You can delete ${issue.key} in Jira.`
            : undefined,
        };
      } catch (err) {
        await apiRequest(`${base}/release`, {
          method: "POST",
          body: { token: begin.token },
        }).catch(() => {});
        throw err;
      }
    }
    await sleep(waitMs);
  }
  throw new Error(
    "Another approver is still creating the coordination issue. Retry in a moment.",
  );
}

/** Staff-facing description of which Jira fields could not be honoured. */
export function describeWarnings(warnings) {
  return [...new Set((warnings || []).filter(Boolean))];
}
