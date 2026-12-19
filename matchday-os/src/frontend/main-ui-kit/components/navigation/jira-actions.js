import { requestJira, view } from "@forge/bridge";

import { toJiraRows } from "./jira-actions-utils";

const JIRA_KEY_PATTERN = /^[A-Z][A-Z0-9]+-\d+$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ACCOUNT_ID_RE = /^[A-Za-z0-9:_.-]{1,128}$/;

/**
 * Classifies the club-invite input. Email addresses are resolved to an
 * Atlassian account id through Jira user search; anything else that is
 * shaped like an account id is looked up directly. Values containing
 * whitespace or an invalid email shape are rejected before any Jira
 * request is made.
 */
export function inviteeKind(value) {
  const input = String(value || "").trim();
  if (!input) return "empty";
  if (EMAIL_RE.test(input)) return "email";
  if (ACCOUNT_ID_RE.test(input)) return "accountId";
  return "invalid";
}

async function jiraHeaders() {
  return {
    accept: "application/json",
    "content-type": "application/json",
  };
}

async function siteUrl() {
  const context = await view.getContext().catch(() => null);
  return context?.siteUrl || "";
}

function issueUrl(base, key) {
  return base ? `${base.replace(/\/$/, "")}/browse/${key}` : "";
}

/**
 * Fetches ONLY the Jira issues that MATCHDAY CONTROL records link
 * to. `issueKeys` must already be validated against the strict
 * PROJ-123 pattern by jiraKeyOf. With no linked keys the request is
 * skipped entirely - the Action Queue never lists every unresolved
 * issue assigned to the user. Returns { rows, siteUrl } or throws;
 * callers treat any failure as "Jira not authorised/unavailable".
 */
export async function fetchJiraWorkItems({ maxResults = 15, issueKeys = [] } = {}) {
  const keys = (issueKeys || [])
    .map((key) => String(key || "").trim())
    .filter((key) => JIRA_KEY_PATTERN.test(key));

  const base = await siteUrl();
  if (!keys.length) {
    return { rows: [], siteUrl: base };
  }

  const response = await requestJira("/rest/api/3/search/jql", {
    method: "POST",
    headers: await jiraHeaders(),
    body: JSON.stringify({
      jql: `key in (${keys.join(", ")}) ORDER BY updated DESC`,
      maxResults,
      fields: ["summary", "status", "assignee", "duedate"],
    }),
  });
  if (!response || !response.ok) {
    throw new Error(`Jira search failed (${response?.status ?? "no response"})`);
  }
  const data = await response.json();
  const issues = Array.isArray(data?.issues) ? data.issues : [];
  return { rows: toJiraRows(issues, base), siteUrl: base };
}

/**
 * Resolves an email address to a Jira user via the user-search
 * endpoint (as the signed-in user). Returns
 * { accountId, displayName, email } or null when Jira knows no
 * matching user. Throws on API failure so callers can tell
 * "not found" apart from "lookup failed".
 *
 * Jira may hide emailAddress for privacy. In that case an exact-email
 * query can still return the account, so a single candidate is accepted
 * as the match. Multiple candidates without a visible exact email are
 * ambiguous and return null rather than risking the wrong account.
 */
export async function findJiraUserByEmail(email) {
  const query = String(email || "").trim();
  if (!EMAIL_RE.test(query)) return null;
  const response = await requestJira(
    `/rest/api/3/user/search?query=${encodeURIComponent(query)}`,
    { method: "GET", headers: await jiraHeaders() },
  );
  if (!response || !response.ok) {
    throw new Error(
      `Jira user lookup failed (${response?.status ?? "no response"})`,
    );
  }
  const data = await response.json();
  const users = (Array.isArray(data) ? data : []).filter(
    (user) => user?.accountId && user.active !== false,
  );
  const lower = query.toLowerCase();
  const exact = users.find(
    (user) =>
      String(user?.emailAddress || "").trim().toLowerCase() === lower,
  );
  if (exact) {
    return {
      accountId: String(exact.accountId),
      displayName: String(exact.displayName || exact.accountId),
      email: String(exact.emailAddress || query),
    };
  }
  if (users.length === 1) {
    const user = users[0];
    return {
      accountId: String(user.accountId),
      displayName: String(user.displayName || user.accountId),
      email: query,
    };
  }
  return null;
}

/**
 * Looks up ONE Jira user by Atlassian account ID
 * (GET /rest/api/3/user?accountId=...). Returns
 * { accountId, displayName } or null on 404. Throws on other
 * API failures so callers can distinguish "not found" from
 * "lookup failed".
 */
export async function lookupJiraUserByAccountId(accountId) {
  const id = String(accountId || "").trim();
  if (!id) return null;
  const response = await requestJira(
    `/rest/api/3/user?accountId=${encodeURIComponent(id)}`,
    { method: "GET", headers: await jiraHeaders() },
  );
  if (response?.status === 404) return null;
  if (!response || !response.ok) {
    throw new Error(
      `Jira user lookup failed (${response?.status ?? "no response"})`,
    );
  }
  const user = await response.json();
  if (!user?.accountId) return null;
  return {
    accountId: String(user.accountId),
    displayName: String(user.displayName || user.accountId),
  };
}

/**
 * Loads the Jira projects the signed-in user can create issues
 * in. Project search does NOT return issue types, so callers
 * must fetch them per project via fetchJiraIssueTypes.
 */
export async function fetchJiraProjects() {
  const response = await requestJira(
    "/rest/api/3/project/search?maxResults=50",
    { method: "GET", headers: await jiraHeaders() },
  );
  if (!response || !response.ok) {
    throw new Error(
      `Jira project search failed (${response?.status ?? "no response"})`,
    );
  }
  const data = await response.json();
  const projects = Array.isArray(data?.values) ? data.values : [];
  return projects
    .filter((project) => project?.key)
    .map((project) => ({
      id: project.id ? String(project.id) : "",
      key: String(project.key),
      name: String(project.name || project.key),
    }));
}

/**
 * Loads the creatable issue types for ONE project. Jira exposes
 * them through a dedicated endpoint
 * (GET /rest/api/3/issuetype/project?projectId=...) - the project
 * search response does not carry them. Subtask types are
 * excluded: they cannot be created standalone.
 */
export async function fetchJiraIssueTypes(projectId) {
  const id = String(projectId || "").trim();
  if (!id) return [];
  const response = await requestJira(
    `/rest/api/3/issuetype/project?projectId=${encodeURIComponent(id)}`,
    { method: "GET", headers: await jiraHeaders() },
  );
  if (!response || !response.ok) {
    throw new Error(
      `Jira issue type lookup failed (${response?.status ?? "no response"})`,
    );
  }
  const data = await response.json();
  const types = Array.isArray(data) ? data : Array.isArray(data?.values) ? data.values : [];
  return types
    .filter((type) => type?.id && type.subtask !== true && type.hierarchyLevel !== -1)
    .map((type) => ({
      id: String(type.id),
      name: String(type.name || type.id),
    }));
}

/**
 * Loads the Jira priorities the signed-in user can set on new
 * issues (GET /rest/api/3/priority). Priority schemes are global
 * in Jira Cloud, so the list is not project-scoped. Returns
 * [{ id, name }] or throws.
 */
export async function fetchJiraPriorities() {
  const response = await requestJira("/rest/api/3/priority", {
    method: "GET",
    headers: await jiraHeaders(),
  });
  if (!response || !response.ok) {
    throw new Error(
      `Jira priority lookup failed (${response?.status ?? "no response"})`,
    );
  }
  const data = await response.json();
  const priorities = Array.isArray(data) ? data : [];
  return priorities
    .filter((p) => p?.id && p?.name)
    .map((p) => ({ id: String(p.id), name: String(p.name) }));
}

/**
 * Returns the first Jira issue carrying `label`, or null. Used for
 * deduplication: a previous attempt may have created the issue but
 * failed before the app saved its key.
 */
async function findIssueByLabel(label) {
  const search = await requestJira("/rest/api/3/search/jql", {
    method: "POST",
    headers: await jiraHeaders(),
    body: JSON.stringify({
      jql: `labels = "${label}" ORDER BY created ASC`,
      maxResults: 1,
      fields: ["summary"],
    }),
  });
  if (!search || !search.ok) {
    throw new Error(
      `Jira issue lookup failed (${search?.status ?? "no response"})`,
    );
  }
  const found = await search.json();
  return Array.isArray(found?.issues) ? found.issues[0] ?? null : null;
}

/**
 * Shared issue-creation core for SCOUT DESK. `buildFields` receives
 * the current assignee/priority (either may have been dropped after
 * a Jira rejection) plus the outward issue link, and must return the
 * full `fields` object for POST /rest/api/3/issue.
 *
 * Jira rejects the WHOLE create when one optional field is invalid
 * (unassignable account, priority not on the project's screen).
 * Drop only the offending optional field, say so, and retry once
 * per field; every other failure surfaces unchanged. Afterwards the
 * issue is read back to confirm the requested assignee/priority
 * were really stored.
 */
async function createIssueWithFallback({
  project,
  issueType,
  summary,
  descriptionDoc,
  labels,
  duedate,
  assigneeAccountId,
  priorityName,
  linkToIssueKey,
}) {
  const base = await siteUrl();
  const warnings = [];
  let assignee = assigneeAccountId ? String(assigneeAccountId) : "";
  let priority = priorityName ? String(priorityName) : "";
  const linkBlock = JIRA_KEY_PATTERN.test(String(linkToIssueKey || ""))
    ? {
        update: {
          issuelinks: [
            {
              add: {
                type: { name: "Relates" },
                outwardIssue: { key: String(linkToIssueKey) },
              },
            },
          ],
        },
      }
    : {};

  const buildBody = () =>
    JSON.stringify({
      fields: {
        project: { key: project },
        issuetype: { id: issueType },
        summary,
        description: descriptionDoc,
        labels,
        ...(duedate ? { duedate } : {}),
        // Atlassian account id only - never a display name.
        ...(assignee ? { assignee: { accountId: assignee } } : {}),
        ...(priority ? { priority: { name: priority } } : {}),
      },
      ...linkBlock,
    });

  let response;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    response = await requestJira("/rest/api/3/issue", {
      method: "POST",
      headers: await jiraHeaders(),
      body: buildBody(),
    });
    if (response?.ok) break;
    const raw = await response?.text?.().catch(() => "");
    let errors = {};
    try {
      errors = JSON.parse(raw || "{}")?.errors || {};
    } catch {
      errors = {};
    }
    if (response?.status === 400 && assignee && errors.assignee) {
      warnings.push(
        `Jira would not assign this issue to the mapped account (${String(errors.assignee).slice(0, 120)}); it was created unassigned. Check the scout's account link and project permissions.`,
      );
      assignee = "";
      continue;
    }
    if (response?.status === 400 && priority && errors.priority) {
      warnings.push(
        `Jira would not set priority "${priority}" on this project (${String(errors.priority).slice(0, 120)}); the project default was used.`,
      );
      priority = "";
      continue;
    }
    throw new Error(
      `Jira issue creation failed (${response?.status ?? "no response"})${raw ? `: ${raw.slice(0, 200)}` : ""}`,
    );
  }
  if (!response || !response.ok) {
    throw new Error(`Jira issue creation failed (${response?.status ?? "no response"})`);
  }
  const created = await response.json();
  const key = String(created?.key || "");
  if (!key) {
    throw new Error("Jira did not return an issue key.");
  }

  // Read the issue back: confirm the requested assignee/priority were
  // really stored (workflow validators or automation can change them).
  // A failed read-back is not an error.
  try {
    if (!assignee && !priority) throw new Error("nothing to verify");
    const check = await requestJira(
      `/rest/api/3/issue/${encodeURIComponent(key)}?fields=assignee,priority`,
      { method: "GET", headers: await jiraHeaders() },
    );
    if (check?.ok) {
      const saved = (await check.json())?.fields || {};
      if (assignee && saved.assignee?.accountId !== assignee) {
        warnings.push(`Jira did not keep the requested assignee on ${key}; check it in Jira.`);
      }
      if (priority && saved.priority?.name !== priority) {
        warnings.push(`Jira did not keep priority "${priority}" on ${key}; check it in Jira.`);
      }
    }
  } catch {
    /* verification is best-effort */
  }
  return { key, url: issueUrl(base, key), reused: false, warnings };
}

/**
 * Creates (or reuses) a Jira issue for an approved action plan.
 *
 * Deduplication: before creating, Jira is searched for the unique
 * `matchday-action-<plan id>` label. If a previous attempt created
 * the issue but the app failed before saving the key, the existing
 * issue is returned instead of a duplicate.
 *
 * The description uses Atlassian Document Format, required by the
 * Jira Cloud REST API v3. Returns { key, url, reused } or throws -
 * permission failures surface to the caller, never silently.
 */
export async function createJiraIssueFromActionPlan({
  projectKey,
  issueTypeId,
  actionPlan,
  fixture,
  assigneeAccountId,
  priorityName,
  linkToIssueKey,
}) {
  const project = String(projectKey || "").trim();
  const issueType = String(issueTypeId || "").trim();
  if (!project) throw new Error("Choose a Jira project first.");
  if (!issueType) throw new Error("Choose a Jira issue type first.");
  if (!actionPlan?.id || !actionPlan?.title) {
    throw new Error("The action plan is missing its id or title.");
  }

  const base = await siteUrl();
  const label = `matchday-action-${actionPlan.id}`;
  const existing = await findIssueByLabel(label);
  if (existing?.key) {
    return {
      key: String(existing.key),
      url: issueUrl(base, existing.key),
      reused: true,
      warnings: [],
    };
  }

  const opponent = fixture?.opponent ? String(fixture.opponent) : "Fixture";
  const kickoff = fixture?.kickoffAt ? String(fixture.kickoffAt) : "";

  return createIssueWithFallback({
    project,
    issueType,
    summary: actionPlan.title,
    descriptionDoc: {
      type: "doc",
      version: 1,
      content: [
        {
          type: "paragraph",
          content: [
            {
              type: "text",
              text:
                `MATCHDAY CONTROL action\n` +
                `Fixture: ${opponent}\n` +
                `Kickoff: ${kickoff}\n` +
                `Action: ${actionPlan.title}`,
            },
          ],
        },
      ],
    },
    labels: ["matchday-control", label],
    duedate: actionPlan.dueOn || undefined,
    assigneeAccountId,
    priorityName,
    linkToIssueKey,
  });
}

/**
 * Creates (or reuses) the Jira task for a SCOUT DESK scouting
 * assignment, e.g. "SCOUT-104 - Evaluate Player A".
 *
 * Deduplication: Jira is searched for the unique
 * `scout-desk-assignment-<assignment id>` label first, so a retry or
 * a second click never produces a duplicate issue. The assignee is
 * the scout's Atlassian account id resolved server-side from their
 * linked login - never a display name and never a client-supplied
 * id. Returns { key, url, reused, warnings } or throws.
 */
export async function createJiraIssueFromScoutingAssignment({
  projectKey,
  issueTypeId,
  assignment,
  target,
  scoutName,
  fixture,
  assigneeAccountId,
  priorityName,
}) {
  const project = String(projectKey || "").trim();
  const issueType = String(issueTypeId || "").trim();
  if (!project) throw new Error("Choose a Jira project first.");
  if (!issueType) throw new Error("Choose a Jira issue type first.");
  if (!assignment?.id || !assignment?.title) {
    throw new Error("The scouting assignment is missing its id or title.");
  }

  const base = await siteUrl();
  const label = `scout-desk-assignment-${assignment.id}`;
  const existing = await findIssueByLabel(label);
  if (existing?.key) {
    return {
      key: String(existing.key),
      url: issueUrl(base, existing.key),
      reused: true,
      warnings: [],
    };
  }

  const lines = [
    "SCOUT DESK scouting assignment",
    `Assignment: ${assignment.title}`,
  ];
  if (target?.name) lines.push(`Player: ${target.name}`);
  if (target?.position) lines.push(`Position: ${target.position}`);
  if (target?.currentClub) lines.push(`Current club: ${target.currentClub}`);
  if (scoutName) lines.push(`Scout: ${scoutName}`);
  if (fixture?.opponent) {
    lines.push(
      `Fixture: ${fixture.opponent}` +
        (fixture.kickoffAt ? ` (${String(fixture.kickoffAt)})` : ""),
    );
  }
  if (assignment.dueOn) lines.push(`Observation deadline: ${assignment.dueOn}`);

  return createIssueWithFallback({
    project,
    issueType,
    summary: assignment.title,
    descriptionDoc: {
      type: "doc",
      version: 1,
      content: [
        {
          type: "paragraph",
          content: [{ type: "text", text: lines.join("\n") }],
        },
      ],
    },
    labels: ["scout-desk", label],
    duedate: assignment.dueOn || undefined,
    assigneeAccountId,
    priorityName,
  });
}

/**
 * Creates (or reuses) the ONE coordination issue for a fixture
 * change, e.g. "MDC - Demo FC vs United - Kickoff Change". Reuse is
 * keyed on the unique `matchday-change-<change event id>` label so a
 * retry or a second approver never produces a second parent.
 * `existingKey` (already persisted on the change event) short-circuits
 * the lookup. Returns { key, url, reused }.
 */
export async function ensureCoordinationIssue({
  projectKey,
  issueTypeId,
  changeEvent,
  fixture,
  existingKey,
}) {
  const base = await siteUrl();
  if (JIRA_KEY_PATTERN.test(String(existingKey || ""))) {
    return { key: existingKey, url: issueUrl(base, existingKey), reused: true };
  }
  const project = String(projectKey || "").trim();
  const issueType = String(issueTypeId || "").trim();
  if (!project || !issueType) throw new Error("Choose a Jira project and issue type first.");
  if (!changeEvent?.id) throw new Error("The change event is missing its id.");

  const label = `matchday-change-${changeEvent.id}`;
  const search = await requestJira("/rest/api/3/search/jql", {
    method: "POST",
    headers: await jiraHeaders(),
    body: JSON.stringify({
      jql: `labels = "${label}" ORDER BY created ASC`,
      maxResults: 1,
      fields: ["summary"],
    }),
  });
  if (!search || !search.ok) {
    throw new Error(`Jira issue lookup failed (${search?.status ?? "no response"})`);
  }
  const found = await search.json();
  const hit = Array.isArray(found?.issues) ? found.issues[0] : null;
  if (hit?.key) {
    return { key: String(hit.key), url: issueUrl(base, hit.key), reused: true };
  }

  const opponent = fixture?.opponent ? String(fixture.opponent) : "Fixture";
  const kind = String(changeEvent.changeType || "change").replace(/_/g, " ");
  const response = await requestJira("/rest/api/3/issue", {
    method: "POST",
    headers: await jiraHeaders(),
    body: JSON.stringify({
      fields: {
        project: { key: project },
        issuetype: { id: issueType },
        summary: `MDC - ${opponent} - ${kind}`,
        description: {
          type: "doc",
          version: 1,
          content: [
            {
              type: "paragraph",
              content: [
                {
                  type: "text",
                  text:
                    `MATCHDAY CONTROL coordination issue\n` +
                    `Fixture: ${opponent}\n` +
                    `Kickoff: ${fixture?.kickoffAt ? String(fixture.kickoffAt) : ""}\n` +
                    `Change: ${changeEvent.title || kind}`,
                },
              ],
            },
          ],
        },
        labels: ["matchday-control", label],
      },
    }),
  });
  if (!response || !response.ok) {
    const detail = await response?.text?.().catch(() => "");
    throw new Error(
      `Jira coordination issue creation failed (${response?.status ?? "no response"})${detail ? `: ${detail.slice(0, 200)}` : ""}`,
    );
  }
  const created = await response.json();
  const key = String(created?.key || "");
  if (!key) throw new Error("Jira did not return an issue key.");
  return { key, url: issueUrl(base, key), reused: false };
}
