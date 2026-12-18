import { describe, expect, it } from "vitest";

import { dedupeAgainstInternal, toJiraRows } from "../components/navigation/jira-actions-utils";

describe("jira action rows", () => {
  it("maps Jira issues to rows with key, title, assignee, due, status and browse link", () => {
    const rows = toJiraRows(
      [
        {
          key: "MD-12",
          fields: {
            summary: "Approve team sheet",
            status: { name: "In Progress" },
            assignee: { displayName: "Sam Coach" },
            duedate: "2026-01-10",
          },
        },
        { key: "", fields: { summary: "no key" } },
      ],
      "https://club.atlassian.net/",
    );
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      jiraKey: "MD-12",
      title: "Approve team sheet",
      owner: "Sam Coach",
      due: "2026-01-10",
      status: "In Progress",
      url: "https://club.atlassian.net/browse/MD-12",
    });
  });

  it("does not invent fields the Jira response did not include", () => {
    const [row] = toJiraRows([{ key: "MD-1", fields: {} }], "https://x.test");
    expect(row.title).toBe("MD-1");
    expect(row.owner).toBe("");
    expect(row.due).toBe("");
    expect(row.status).toBe("");
  });

  it("drops Jira issues already represented by an internal record's jiraKey", () => {
    const jiraRows = toJiraRows(
      [
        { key: "MD-1", fields: { summary: "linked" } },
        { key: "MD-2", fields: { summary: "unlinked" } },
      ],
      "https://x.test",
    );
    const internal = [{ jiraKey: "MD-1" }, { jiraKey: "" }];
    const result = dedupeAgainstInternal(jiraRows, internal);
    expect(result.map((r) => r.jiraKey)).toEqual(["MD-2"]);
  });
});
