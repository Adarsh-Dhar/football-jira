import { beforeEach, describe, expect, it, vi } from "vitest";
import { requestJira } from "@forge/bridge";

import {
  createJiraIssueFromActionPlan,
  fetchJiraWorkItems,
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
