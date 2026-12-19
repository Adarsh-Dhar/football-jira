import { describe, expect, it } from "vitest";

import { summariseScouting } from "../components/dashboard/scout-dashboard-utils";

describe("summariseScouting", () => {
  const today = "2026-12-19";

  it("degrades to zeros when every source is empty", () => {
    const s = summariseScouting({ today });
    expect(s.players.total).toBe(0);
    expect(s.assignments).toMatchObject({ assigned: 0, completed: 0, cancelled: 0, overdue: 0, upcoming: [] });
    expect(s.reports).toMatchObject({ draft: 0, submitted: 0 });
    expect(s.shortlists).toMatchObject({ total: 0, open: 0 });
  });

  it("counts players by recorded status and files unknown statuses under discovered", () => {
    const s = summariseScouting({
      today,
      targets: [{ status: "monitoring" }, { status: "Signed" }, { status: "weird" }, {}],
    });
    expect(s.players.byStage).toEqual({ discovered: 2, monitoring: 1, shortlisted: 0, signed: 1, rejected: 0 });
  });

  it("separates overdue from upcoming open assignments and sorts by due date", () => {
    const s = summariseScouting({
      today,
      assignments: [
        { id: "a", status: "assigned", dueOn: "2026-12-10" },
        { id: "b", status: "assigned", dueOn: "2026-12-30" },
        { id: "c", status: "assigned", dueOn: "2026-12-20T09:00:00Z" },
        { id: "d", status: "assigned" },
        { id: "e", status: "completed", dueOn: "2026-12-01" },
        { id: "f", status: "cancelled", dueOn: "2026-12-25" },
      ],
    });
    expect(s.assignments).toMatchObject({ total: 6, assigned: 4, completed: 1, cancelled: 1, overdue: 1 });
    expect(s.assignments.upcoming.map((a) => a.id)).toEqual(["c", "b"]);
  });

  it("counts draft and submitted reports and open shortlists", () => {
    const s = summariseScouting({
      today,
      reports: [{ status: "draft" }, { status: "submitted" }, { status: "submitted" }],
      shortlists: [{ status: "open" }, { status: "closed" }, {}],
    });
    expect(s.reports).toEqual({ total: 3, draft: 1, submitted: 2 });
    expect(s.shortlists).toEqual({ total: 3, open: 2 });
  });
});
