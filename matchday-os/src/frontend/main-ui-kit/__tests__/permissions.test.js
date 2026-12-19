import { describe, expect, it } from "vitest";

import {
  canPerform,
  canSeePage,
} from "../workflows/permissions";

// Coach versus staff approval controls for fixture-change action
// plans. The backend permission bundle is the real boundary; these
// gates only decide whether the buttons render.
describe("action-plan approval gates", () => {
  it("staff can approve and reject change-impact action plans", () => {
    expect(canPerform("change-impact-engine/action-plans", "approve", ["staff"])).toBe(true);
    expect(canPerform("change-impact-engine/action-plans", "reject", ["staff"])).toBe(true);
  });

  it("admin can approve and reject change-impact action plans", () => {
    expect(canPerform("change-impact-engine/action-plans", "approve", ["admin"])).toBe(true);
    expect(canPerform("change-impact-engine/action-plans", "reject", ["admin"])).toBe(true);
  });

  it("coach can view the Changes tab but cannot approve or reject", () => {
    expect(canSeePage("matchweek", ["coach"])).toBe(true);
    expect(canPerform("change-impact-engine/action-plans", "approve", ["coach"])).toBe(false);
    expect(canPerform("change-impact-engine/action-plans", "reject", ["coach"])).toBe(false);
  });

  it("a role with no gate match cannot approve", () => {
    expect(canPerform("change-impact-engine/action-plans", "approve", ["viewer"])).toBe(false);
    expect(canPerform("change-impact-engine/action-plans", "approve", [])).toBe(false);
  });
});
