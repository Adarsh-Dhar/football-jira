import { describe, expect, it } from "vitest";

import { computeFixtureReadiness } from "../components/navigation/fixture-readiness";

// The audit's status table: blocked/overdue/declined => At risk;
// everything resolved => Ready; no plan => Plan required; else
// In progress. Open fixture-change action plans count as incomplete
// work, so a fixture with resolved matchweek tasks but open impact
// actions can never read "Ready".
describe("computeFixtureReadiness", () => {
  const base = {
    loading: false,
    blockedCount: 0,
    overdueCount: 0,
    declinedSignoffs: 0,
    unsignedSignoffs: 0,
    hasOperationalPlan: true,
    hasWorkItems: true,
    incompleteCount: 0,
  };

  it("reports Assessing while any source is still loading", () => {
    expect(computeFixtureReadiness({ ...base, loading: true })).toEqual({
      label: "Assessing…",
      appearance: "inprogress",
    });
  });

  it.each([
    ["a blocked task", { blockedCount: 1 }],
    ["an overdue task", { overdueCount: 1 }],
    ["an overdue change action", { overdueCount: 1 }],
    ["a declined sign-off", { declinedSignoffs: 1 }],
  ])("is At risk with %s", (_name, patch) => {
    expect(computeFixtureReadiness({ ...base, ...patch })).toEqual({
      label: "At risk",
      appearance: "danger",
    });
  });

  it("is Plan required when no operational plan exists", () => {
    expect(
      computeFixtureReadiness({
        ...base,
        hasOperationalPlan: false,
        hasWorkItems: false,
      }),
    ).toEqual({ label: "Plan required", appearance: "warning" });
  });

  it("is Ready only when every task and change action is resolved", () => {
    expect(computeFixtureReadiness(base)).toEqual({
      label: "Ready",
      appearance: "success",
    });
  });

  it("stays In progress while work remains open", () => {
    expect(computeFixtureReadiness({ ...base, incompleteCount: 2 })).toEqual({
      label: "In progress",
      appearance: "inprogress",
    });
  });

  it("never reports Ready while fixture-change action plans are open", () => {
    // All matchweek tasks done, but two approved impact actions are
    // still unresolved - the audit's false-readiness bug.
    expect(
      computeFixtureReadiness({ ...base, incompleteCount: 2 }),
    ).not.toMatchObject({ label: "Ready" });
  });

  it("stays In progress while required sign-offs are missing or pending", () => {
    // The audit's second readiness bug: all tasks and change
    // actions resolved, but departments have not signed off yet.
    expect(
      computeFixtureReadiness({ ...base, unsignedSignoffs: 3 }),
    ).toEqual({ label: "In progress", appearance: "inprogress" });
  });

  it("is In progress for a matchweek with no tasks yet", () => {
    expect(
      computeFixtureReadiness({ ...base, hasWorkItems: false, incompleteCount: 0 }),
    ).toEqual({ label: "In progress", appearance: "inprogress" });
  });
});
