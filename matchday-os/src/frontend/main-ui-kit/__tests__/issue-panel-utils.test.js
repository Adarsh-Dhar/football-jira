import { describe, expect, it } from "vitest";
import {
  fixtureLabel,
  issueKeyFromContext,
  panelState,
} from "../../issue-panel/issue-panel-utils";

describe("issue panel utils", () => {
  it("accepts only well-formed issue keys", () => {
    expect(issueKeyFromContext({ extension: { issue: { key: "MDC-102" } } })).toBe("MDC-102");
    expect(issueKeyFromContext({ extension: { issue: { key: "x; drop" } } })).toBe("");
    expect(issueKeyFromContext(null)).toBe("");
  });
  it("builds a fixture label from opponent and kickoff", () => {
    expect(
      fixtureLabel({ opponent: "Rovers", kickoffAt: "2026-12-21T19:00:00Z" }),
    ).toBe("Rovers · 2026-12-21T19:00:00Z");
    expect(fixtureLabel({ opponent: "Rovers" })).toBe("Rovers");
    expect(fixtureLabel(undefined)).toBe("");
  });
  it("maps errors to panel states", () => {
    expect(panelState(null)).toBe("ready");
    expect(panelState({ status: 404 })).toBe("unlinked");
    expect(panelState({ status: 403 })).toBe("denied");
    expect(panelState({ status: 500 })).toBe("error");
  });
});
