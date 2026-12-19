// Unified fixture readiness for MATCHDAY CONTROL.
//
// ONE calculation across every operational input for a fixture:
// matchweek tasks, fixture-change action plans and departmental
// sign-offs. Open impact work can never leave a fixture looking
// "Ready". Pure function so the status table is unit-testable.

/**
 * @param {object} input
 * @param {boolean} input.loading - any source still loading
 * @param {number} input.blockedCount - blocked matchweek tasks
 * @param {number} input.overdueCount - overdue tasks + overdue open plans
 * @param {number} input.declinedSignoffs - declined department sign-offs
 * @param {number} input.unsignedSignoffs - required departments with no
 *   signed sign-off yet (missing or still pending)
 * @param {boolean} input.hasOperationalPlan - a matchweek or any plan/task exists
 * @param {boolean} input.hasWorkItems - tasks or change plans exist at all
 * @param {number} input.incompleteCount - open tasks + unresolved plans
 * @returns {{ label: string, appearance: string }}
 */
export function computeFixtureReadiness({
  loading = false,
  blockedCount = 0,
  overdueCount = 0,
  declinedSignoffs = 0,
  unsignedSignoffs = 0,
  hasOperationalPlan = false,
  hasWorkItems = false,
  incompleteCount = 0,
} = {}) {
  if (loading) {
    return { label: "Assessing…", appearance: "inprogress" };
  }
  if (blockedCount > 0 || overdueCount > 0 || declinedSignoffs > 0) {
    return { label: "At risk", appearance: "danger" };
  }
  if (!hasOperationalPlan) {
    return { label: "Plan required", appearance: "warning" };
  }
  // Everything is closed: Ready also requires every required
  // department to have signed off - a missing or still-pending
  // sign-off means the match is NOT ready.
  if (hasWorkItems && incompleteCount === 0 && unsignedSignoffs === 0) {
    return { label: "Ready", appearance: "success" };
  }
  return { label: "In progress", appearance: "inprogress" };
}
