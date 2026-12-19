import { beforeEach, describe, expect, it, vi } from "vitest";
import { requestJira } from "@forge/bridge";

import {
  createJiraIssueFromActionPlan,
  fetchJiraIssueTypes,
  fetchJiraProjects,
  fetchJiraWorkItems,
  findJiraUserByEmail,
  inviteeKind,
  lookupJiraUserByAccountId,
} from "../components/navigation/jira-actions";

const ACTION_PLAN = {
  id: "plan-1",
  title: "Reconfirm travel and accommodation",
  dueOn: "2026-12-20",
};
const FIXTURE = { opponent: "Rovers", kickoffAt: "2026-12-21T19:00:00Z" };

function jiraResponse(status, body) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
    text: async () => JSON.stringify(body),
  };
}

describe("inviteeKind", () => {
  it("classifies email, account id, invalid and empty invitee input", () => {
    expect(inviteeKind("scout@club.com")).toBe("email");
    expect(inviteeKind("712020:abc123-def456")).toBe("accountId");
    expect(inviteeKind("bad value")).toBe("invalid");
    expect(inviteeKind("")).toBe("empty");
  });
});

describe("findJiraUserByEmail", () => {
  beforeEach(() => vi.mocked(requestJira).mockReset());

  it("returns the exact email match from Jira user search", async () => {
    vi.mocked(requestJira).mockResolvedValue(
      jiraResponse(200, [
        {
          accountId: "acct-1",
          displayName: "Alex Scout",
          emailAddress: "alex@club.com",
          active: true,
        },
        {
          accountId: "acct-2",
          displayName: "Other User",
          emailAddress: "other@club.com",
          active: true,
        },
      ]),
    );

    await expect(findJiraUserByEmail("alex@club.com")).resolves.toEqual({
      accountId: "acct-1",
      displayName: "Alex Scout",
      email: "alex@club.com",
    });
    expect(vi.mocked(requestJira).mock.calls[0][0]).toBe(
      "/rest/api/3/user/search?query=alex%40club.com",
    );
  });

  it("accepts a single candidate when Jira hides the email address", async () => {
    vi.mocked(requestJira).mockResolvedValue(
      jiraResponse(200, [
        { accountId: "acct-hidden", displayName: "Hidden Email", active: true },
      ]),
    );

    await expect(findJiraUserByEmail("hidden@club.com")).resolves.toEqual({
      accountId: "acct-hidden",
      displayName: "Hidden Email",
      email: "hidden@club.com",
    });
  });

  it("returns null for ambiguous candidates without an exact email", async () => {
    vi.mocked(requestJira).mockResolvedValue(
      jiraResponse(200, [
        { accountId: "acct-1", displayName: "One", active: true },
        { accountId: "acct-2", displayName: "Two", active: true },
      ]),
    );

    await expect(findJiraUserByEmail("maybe@club.com")).resolves.toBeNull();
  });

  it("does not call Jira for non-email input", async () => {
    await expect(findJiraUserByEmail("712020:abc123")).resolves.toBeNull();
    expect(requestJira).not.toHaveBeenCalled();
  });
});

describe("lookupJiraUserByAccountId", () => {
  beforeEach(() => vi.mocked(requestJira).mockReset());

  it("returns the Jira user for an account id", async () => {
    vi.mocked(requestJira).mockResolvedValue(
      jiraResponse(200, { accountId: "acct-9", displayName: "Account Nine" }),
    );

    await expect(lookupJiraUserByAccountId("acct-9")).resolves.toEqual({
      accountId: "acct-9",
      displayName: "Account Nine",
    });
    expect(vi.mocked(requestJira).mock.calls[0][0]).toBe(
      "/rest/api/3/user?accountId=acct-9",
    );
  });

  it("returns null when Jira has no such user", async () => {
    vi.mocked(requestJira).mockResolvedValue(jiraResponse(404, {}));
    await expect(lookupJiraUserByAccountId("missing")).resolves.toBeNull();
  });
});

describe("fetchJiraWorkItems", () => {
  beforeEach(() => vi.mocked(requestJira).mockReset());

  it("skips the Jira request entirely when no issues are linked", async () => {
    const result = await fetchJiraWorkItems({ issueKeys: [] });
    expect(result.rows).toEqual([]);
    expect(requestJira).not.toHaveBeenCalled();
  });

  it("fetches only the explicitly linked issue keys", async () => {
    vi.mocked(requestJira).mockResolvedValue(
      jiraResponse(200, {
        issues: [
          {
            key: "MD-7",
            fields: {
              summary: "Reconfirm travel",
              status: { name: "To Do" },
              assignee: { displayName: "Sam" },
              duedate: "2026-12-20",
            },
          },
        ],
      }),
    );
    const { rows } = await fetchJiraWorkItems({ issueKeys: ["MD-7", "bad key"] });
    expect(requestJira).toHaveBeenCalledTimes(1);
    const [, options] = vi.mocked(requestJira).mock.calls[0];
    expect(options.body).toContain("key in (MD-7)");
    expect(options.body).not.toContain("currentUser()");
    expect(rows[0].jiraKey).toBe("MD-7");
    expect(rows[0].url).toBe("https://club.atlassian.net/browse/MD-7");
  });
});

describe("fetchJiraProjects", () => {
  beforeEach(() => vi.mocked(requestJira).mockReset());

  it("loads projects with id, key and name", async () => {
    vi.mocked(requestJira).mockResolvedValue(
      jiraResponse(200, {
        values: [
          { id: "10000", key: "MD", name: "Matchday" },
          { key: "OPS" },
          { name: "no key - dropped" },
        ],
      }),
    );
    const projects = await fetchJiraProjects();
    expect(projects).toEqual([
      { id: "10000", key: "MD", name: "Matchday" },
      { id: "", key: "OPS", name: "OPS" },
    ]);
    expect(vi.mocked(requestJira).mock.calls[0][0]).toBe(
      "/rest/api/3/project/search?maxResults=50",
    );
  });

  it("throws when the project search fails", async () => {
    vi.mocked(requestJira).mockResolvedValue(jiraResponse(403, {}));
    await expect(fetchJiraProjects()).rejects.toThrow("403");
  });
});

describe("fetchJiraIssueTypes", () => {
  beforeEach(() => vi.mocked(requestJira).mockReset());

  it("loads issue types from the dedicated per-project endpoint", async () => {
    vi.mocked(requestJira).mockResolvedValue(
      jiraResponse(200, [
        { id: "10001", name: "Task" },
        { id: "10002", name: "Bug" },
        { id: "10003", name: "Sub-task", subtask: true },
        { id: "10004", name: "Epic", hierarchyLevel: 1 },
      ]),
    );
    const types = await fetchJiraIssueTypes("10000");
    expect(vi.mocked(requestJira).mock.calls[0][0]).toBe(
      "/rest/api/3/issuetype/project?projectId=10000",
    );
    // Subtasks are excluded - they cannot be created standalone.
    expect(types).toEqual([
      { id: "10001", name: "Task" },
      { id: "10002", name: "Bug" },
      { id: "10004", name: "Epic" },
    ]);
  });

  it("returns an empty list for an empty issue-type response", async () => {
    vi.mocked(requestJira).mockResolvedValue(jiraResponse(200, []));
    await expect(fetchJiraIssueTypes("10000")).resolves.toEqual([]);
  });

  it("returns an empty list without calling Jira for a blank project id", async () => {
    await expect(fetchJiraIssueTypes("")).resolves.toEqual([]);
    expect(requestJira).not.toHaveBeenCalled();
  });

  it("throws when the issue-type lookup fails", async () => {
    vi.mocked(requestJira).mockResolvedValue(jiraResponse(500, {}));
    await expect(fetchJiraIssueTypes("10000")).rejects.toThrow("500");
  });
});

describe("createJiraIssueFromActionPlan", () => {
  beforeEach(() => vi.mocked(requestJira).mockReset());

  it("reuses an existing issue carrying the action-plan label", async () => {
    vi.mocked(requestJira).mockResolvedValue(
      jiraResponse(200, { issues: [{ key: "MD-55", fields: { summary: "x" } }] }),
    );
    const result = await createJiraIssueFromActionPlan({
      projectKey: "MD",
      issueTypeId: "10001",
      actionPlan: ACTION_PLAN,
      fixture: FIXTURE,
    });
    expect(result).toMatchObject({ key: "MD-55", reused: true });
    // Only the label search ran - no create call.
    expect(requestJira).toHaveBeenCalledTimes(1);
    expect(vi.mocked(requestJira).mock.calls[0][0]).toBe("/rest/api/3/search/jql");
  });

  it("creates an ADF issue when no labelled issue exists", async () => {
    vi.mocked(requestJira)
      .mockResolvedValueOnce(jiraResponse(200, { issues: [] }))
      .mockResolvedValueOnce(jiraResponse(201, { key: "MD-56" }));

    const result = await createJiraIssueFromActionPlan({
      projectKey: "MD",
      issueTypeId: "10001",
      actionPlan: ACTION_PLAN,
      fixture: FIXTURE,
    });

    expect(result).toMatchObject({ key: "MD-56", reused: false });
    expect(vi.mocked(requestJira)).toHaveBeenCalledTimes(2);
    const [path, options] = vi.mocked(requestJira).mock.calls[1];
    expect(path).toBe("/rest/api/3/issue");
    expect(options.method).toBe("POST");
    const body = JSON.parse(options.body);
    expect(body.fields.project).toEqual({ key: "MD" });
    expect(body.fields.issuetype).toEqual({ id: "10001" });
    expect(body.fields.summary).toBe(ACTION_PLAN.title);
    expect(body.fields.duedate).toBe("2026-12-20");
    expect(body.fields.labels).toContain("matchday-control");
    expect(body.fields.labels).toContain("matchday-action-plan-1");
    expect(body.fields.description.type).toBe("doc");
    expect(body.fields.description.content[0].content[0].text).toContain("Fixture: Rovers");
  });

  it("validates project and issue type before calling Jira", async () => {
    await expect(
      createJiraIssueFromActionPlan({
        projectKey: "",
        issueTypeId: "10001",
        actionPlan: ACTION_PLAN,
        fixture: FIXTURE,
      }),
    ).rejects.toThrow("project");
    expect(requestJira).not.toHaveBeenCalled();
  });

  it("surfaces Jira permission errors instead of pretending success", async () => {
    vi.mocked(requestJira)
      .mockResolvedValueOnce(jiraResponse(200, { issues: [] }))
      .mockResolvedValueOnce(jiraResponse(403, { errorMessages: ["no permission"] }));
    await expect(
      createJiraIssueFromActionPlan({
        projectKey: "MD",
        issueTypeId: "10001",
        actionPlan: ACTION_PLAN,
        fixture: FIXTURE,
      }),
    ).rejects.toThrow("403");
  });
});

describe("createJiraIssueFromActionPlan field fallbacks", () => {
  const search = () => jiraResponse(200, { issues: [] });
  const created = () => jiraResponse(201, { key: "MD-9" });
  const verify = (fields) => jiraResponse(200, { fields });

  beforeEach(() => vi.mocked(requestJira).mockReset());

  it("retries without an assignee Jira rejects and reports it", async () => {
    vi.mocked(requestJira)
      .mockResolvedValueOnce(search())
      .mockResolvedValueOnce(jiraResponse(400, { errors: { assignee: "User cannot be assigned issues." } }))
      .mockResolvedValueOnce(created())
      .mockResolvedValueOnce(verify({}));
    const r = await createJiraIssueFromActionPlan({
      projectKey: "MD", issueTypeId: "1", actionPlan: ACTION_PLAN, fixture: FIXTURE,
      assigneeAccountId: "bad-account",
    });
    expect(r.key).toBe("MD-9");
    expect(r.warnings.join(" ")).toMatch(/unassigned/);
    const second = JSON.parse(vi.mocked(requestJira).mock.calls[2][1].body);
    expect(second.fields.assignee).toBeUndefined();
  });

  it("retries without a priority the project does not accept", async () => {
    vi.mocked(requestJira)
      .mockResolvedValueOnce(search())
      .mockResolvedValueOnce(jiraResponse(400, { errors: { priority: "Field 'priority' cannot be set." } }))
      .mockResolvedValueOnce(created())
      .mockResolvedValueOnce(verify({}));
    const r = await createJiraIssueFromActionPlan({
      projectKey: "MD", issueTypeId: "1", actionPlan: ACTION_PLAN, fixture: FIXTURE,
      priorityName: "High",
    });
    expect(r.warnings.join(" ")).toMatch(/priority "High"/);
  });

  it("warns when the saved priority/assignee differ from what was requested", async () => {
    vi.mocked(requestJira)
      .mockResolvedValueOnce(search())
      .mockResolvedValueOnce(created())
      .mockResolvedValueOnce(verify({ assignee: { accountId: "other" }, priority: { name: "Low" } }));
    const r = await createJiraIssueFromActionPlan({
      projectKey: "MD", issueTypeId: "1", actionPlan: ACTION_PLAN, fixture: FIXTURE,
      assigneeAccountId: "acct-1", priorityName: "High",
    });
    expect(r.warnings).toHaveLength(2);
  });

  it("does not warn when everything was stored", async () => {
    vi.mocked(requestJira)
      .mockResolvedValueOnce(search())
      .mockResolvedValueOnce(created())
      .mockResolvedValueOnce(verify({ assignee: { accountId: "acct-1" }, priority: { name: "High" } }));
    const r = await createJiraIssueFromActionPlan({
      projectKey: "MD", issueTypeId: "1", actionPlan: ACTION_PLAN, fixture: FIXTURE,
      assigneeAccountId: "acct-1", priorityName: "High",
    });
    expect(r.warnings).toEqual([]);
  });

  it("still surfaces unrelated Jira failures", async () => {
    vi.mocked(requestJira)
      .mockResolvedValueOnce(search())
      .mockResolvedValueOnce(jiraResponse(403, { errorMessages: ["no permission"] }));
    await expect(createJiraIssueFromActionPlan({
      projectKey: "MD", issueTypeId: "1", actionPlan: ACTION_PLAN, fixture: FIXTURE,
    })).rejects.toThrow(/403/);
  });

  it("reuses an existing issue after a partial earlier attempt (no duplicate)", async () => {
    vi.mocked(requestJira).mockResolvedValueOnce(jiraResponse(200, { issues: [{ key: "MD-4" }] }));
    const r = await createJiraIssueFromActionPlan({
      projectKey: "MD", issueTypeId: "1", actionPlan: ACTION_PLAN, fixture: FIXTURE,
    });
    expect(r).toMatchObject({ key: "MD-4", reused: true });
    expect(requestJira).toHaveBeenCalledTimes(1);
  });
});
