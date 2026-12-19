import { describe, expect, it, vi } from "vitest";
import {
  resolveAssignee,
  resolveCoordination,
} from "../components/navigation/jira-approval-flow";

const ok = (data) => ({ data });

describe("resolveAssignee", () => {
  it("returns the mapped Atlassian account id", async () => {
    const api = vi.fn(async () => ok([{ departmentKey: "travel", atlassianAccountId: "acct-1" }]));
    expect(await resolveAssignee(api, "travel", "Travel")).toEqual({ accountId: "acct-1" });
  });
  it("warns when the department has no mapping", async () => {
    const api = vi.fn(async () => ok([]));
    const r = await resolveAssignee(api, "kit", "Kit");
    expect(r.accountId).toBeUndefined();
    expect(r.warning).toMatch(/No Jira assignee is mapped for Kit/);
  });
  it("warns (and does not throw) when the lookup fails", async () => {
    const api = vi.fn(async () => { throw new Error("boom"); });
    const r = await resolveAssignee(api, "kit", "Kit");
    expect(r.warning).toMatch(/could not be loaded \(boom\)/);
  });
});

describe("resolveCoordination", () => {
  const changeEvent = { id: "ev-1" };

  it("reuses a key already saved on the change event without any call", async () => {
    const api = vi.fn();
    const r = await resolveCoordination({
      apiRequest: api, ensureIssue: vi.fn(), changeEvent: { id: "e", jiraCoordinationKey: "MDC-1" },
    });
    expect(r.key).toBe("MDC-1");
    expect(api).not.toHaveBeenCalled();
  });

  it("creates once, links with the reservation token and returns the key", async () => {
    const api = vi.fn(async (path) =>
      path.endsWith("/begin") ? ok({ key: null, token: "t1" })
        : ok({ jiraCoordinationKey: "MDC-5", duplicateCreated: false }));
    const ensureIssue = vi.fn(async () => ({ key: "MDC-5" }));
    const r = await resolveCoordination({ apiRequest: api, ensureIssue, changeEvent });
    expect(r).toEqual({ key: "MDC-5", warning: undefined });
    expect(ensureIssue).toHaveBeenCalledTimes(1);
    expect(api.mock.calls[1][1].body).toEqual({ issueKey: "MDC-5", token: "t1" });
  });

  it("waits while another approver holds the reservation, then uses their key", async () => {
    const answers = [ok({ key: null, token: null, inProgress: true }), ok({ key: "MDC-8" })];
    const api = vi.fn(async () => answers.shift());
    const ensureIssue = vi.fn();
    const sleep = vi.fn(async () => {});
    const r = await resolveCoordination({ apiRequest: api, ensureIssue, changeEvent, sleep });
    expect(r.key).toBe("MDC-8");
    expect(ensureIssue).not.toHaveBeenCalled();
    expect(sleep).toHaveBeenCalledTimes(1);
  });

  it("releases the reservation and rethrows when creation fails", async () => {
    const api = vi.fn(async (path) => (path.endsWith("/begin") ? ok({ token: "t9" }) : ok({})));
    const ensureIssue = vi.fn(async () => { throw new Error("Jira 403"); });
    await expect(resolveCoordination({ apiRequest: api, ensureIssue, changeEvent })).rejects.toThrow("Jira 403");
    const release = api.mock.calls.find(([p]) => p.endsWith("/release"));
    expect(release[1].body).toEqual({ token: "t9" });
  });

  it("reports a duplicate created by a concurrent approval", async () => {
    const api = vi.fn(async (path) =>
      path.endsWith("/begin") ? ok({ token: "t" })
        : ok({ jiraCoordinationKey: "MDC-1", duplicateCreated: true }));
    const r = await resolveCoordination({ apiRequest: api, ensureIssue: async () => ({ key: "MDC-2" }), changeEvent });
    expect(r.key).toBe("MDC-1");
    expect(r.warning).toMatch(/MDC-2/);
  });

  it("gives up with a clear error if the reservation never frees", async () => {
    const api = vi.fn(async () => ok({ key: null, token: null, inProgress: true }));
    await expect(resolveCoordination({
      apiRequest: api, ensureIssue: vi.fn(), changeEvent, sleep: async () => {}, attempts: 3,
    })).rejects.toThrow(/Another approver/);
    expect(api).toHaveBeenCalledTimes(3);
  });
});
