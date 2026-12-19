import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  CLUB_ROLE_NAMES,
  hasPermission,
  permissionsForRoles,
} from "../../../../shared/permissions/index.ts";
import { Permission } from "../../policies/permissions.ts";

/**
 * Phase 11 role bundles. These tests pin the exact grant boundary
 * for the three scouting roles: what each role must be able to do,
 * and - just as important - which reviewer/admin grants it must
 * NOT hold. Wildcards are exercised through hasPermission so a
 * bundle that only looks right on paper still fails here.
 */

function grantsFor(role: string): string[] {
  return permissionsForRoles([role]);
}

function assertHas(role: string, permissions: string[]) {
  const grants = grantsFor(role);
  for (const required of permissions) {
    assert.ok(
      hasPermission(grants, required),
      `${role} must hold ${required}`,
    );
  }
}

function assertLacks(role: string, permissions: string[]) {
  const grants = grantsFor(role);
  for (const required of permissions) {
    assert.ok(
      !hasPermission(grants, required),
      `${role} must not hold ${required}`,
    );
  }
}

describe("scouting role names", () => {
  it("registers head_scout, scout and recruitment_director", () => {
    for (const role of ["head_scout", "scout", "recruitment_director"]) {
      assert.ok(
        (CLUB_ROLE_NAMES as readonly string[]).includes(role),
        `${role} missing from CLUB_ROLE_NAMES`,
      );
    }
  });
});

describe("head_scout bundle", () => {
  const ROLE = "head_scout";

  it("can run the scouting workflow", () => {
    assertHas(ROLE, [
      Permission.ScoutingAssignmentsRead,
      Permission.ScoutingAssignmentsManage,
      Permission.ScoutingAssignmentsApprove,
      Permission.TargetsRead,
      Permission.TargetsManage,
      Permission.ScoutingReportsRead,
      Permission.ScoutingReportsManage,
      Permission.ScoutingReportsSubmit,
      Permission.ShortlistsRead,
      Permission.ShortlistsManage,
      Permission.ScoutsRead,
      Permission.ScoutsManage,
      Permission.ReportsRead,
      Permission.ReportsManage,
      Permission.ApprovalsRead,
      Permission.ApprovalsManage,
      "season.restricted.squad-plans.read",
    ]);
  });

  it("cannot approve recruitment decisions or read medical requests", () => {
    // Approvals are the recruitment director's call; the head scout
    // prepares and manages them but the approve route requires
    // ApprovalsApprove, which this bundle deliberately omits.
    assertLacks(ROLE, [
      Permission.ApprovalsApprove,
      Permission.MedicalRequestsRead,
      Permission.MedicalRequestsManage,
      Permission.DueDiligenceRead,
      Permission.DueDiligenceManage,
      Permission.ScoutingReportsApprove,
    ]);
  });
});

describe("scout bundle", () => {
  const ROLE = "scout";

  it("can read targets, work assignments and submit reports", () => {
    assertHas(ROLE, [
      Permission.ScoutingAssignmentsRead,
      Permission.TargetsRead,
      Permission.ScoutingReportsRead,
      Permission.ScoutingReportsSubmit,
      Permission.ShortlistsRead,
      Permission.ScoutsRead,
    ]);
  });

  it("holds no manage grant - reviewers rights stay with managers", () => {
    assertLacks(ROLE, [
      Permission.ScoutingReportsManage,
      Permission.ShortlistsManage,
      Permission.ScoutsManage,
      Permission.ScoutingAssignmentsManage,
      Permission.ScoutingAssignmentsApprove,
      Permission.TargetsManage,
      Permission.ScoutingReportsApprove,
      Permission.ApprovalsRead,
      Permission.ApprovalsManage,
      Permission.ApprovalsApprove,
      Permission.MedicalRequestsRead,
      Permission.MedicalRequestsManage,
      Permission.DueDiligenceRead,
      Permission.DueDiligenceManage,
      Permission.ReportsRead,
      Permission.ReportsManage,
      Permission.MeetingsRead,
      Permission.MeetingsManage,
      Permission.TrialsRead,
      Permission.TrialsManage,
      "season.restricted.squad-plans.read",
    ]);
  });
});

describe("recruitment_director bundle", () => {
  const ROLE = "recruitment_director";

  it("can review evidence and record the decision", () => {
    assertHas(ROLE, [
      Permission.ShortlistsRead,
      Permission.TargetsRead,
      Permission.ScoutingReportsRead,
      Permission.ApprovalsRead,
      Permission.ApprovalsApprove,
      Permission.ReportsRead,
      "season.restricted.squad-plans.read",
    ]);
  });

  it("cannot manage shortlists, reports, targets or assignments", () => {
    assertLacks(ROLE, [
      Permission.ShortlistsManage,
      Permission.ScoutingReportsManage,
      Permission.ScoutingReportsSubmit,
      Permission.TargetsManage,
      Permission.ScoutingAssignmentsRead,
      Permission.ScoutingAssignmentsManage,
      Permission.ScoutingAssignmentsApprove,
      Permission.ScoutsRead,
      Permission.ScoutsManage,
      Permission.ApprovalsManage,
      Permission.MedicalRequestsRead,
      Permission.MedicalRequestsManage,
      Permission.DueDiligenceRead,
      Permission.DueDiligenceManage,
      Permission.ReportsManage,
    ]);
  });
});

describe("shared ops baseline", () => {
  it("every scouting role keeps the shared calendar/tasks/notifications reads", () => {
    for (const role of ["head_scout", "scout", "recruitment_director"]) {
      const grants = grantsFor(role);
      for (const required of [
        "shared.calendar.read",
        "shared.tasks.read",
        "shared.notifications.read",
      ]) {
        assert.ok(hasPermission(grants, required), `${role} lacks ${required}`);
      }
    }
  });
});
