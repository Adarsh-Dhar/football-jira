import { describe, expect, it } from "vitest";
import {
  issueKeyFromContext,
  kickoffLines,
  panelState,
} from "../../issue-panel/issue-panel-utils";

describe("issue panel utils", () => {
  it("accepts only well-formed issue keys", () => {
    expect(issueKeyFromContext({ extension: { issue: { key: "MDC-102" } } })).toBe("MDC-102");
    expect(issueKeyFromContext({ extension: { issue: { key: "x; drop" } } })).toBe("");
    expect(issueKeyFromContext(null)).toBe("");
  });
  it("extracts kickoff lines when present", () => {
    expect(kickoffLines({ previousKickoffAt: "a", newKickoffAt: "b" })).toHaveLength(2);
    expect(kickoffLines(undefined)).toEqual([]);
  });
  it("maps errors to panel states", () => {
    expect(panelState(null)).toBe("ready");
    expect(panelState({ status: 404 })).toBe("unlinked");
    expect(panelState({ status: 403 })).toBe("denied");
    expect(panelState({ status: 500 })).toBe("error");
  });
});
