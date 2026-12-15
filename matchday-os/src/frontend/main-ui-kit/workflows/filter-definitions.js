// Filter definitions for the dedicated screens.
//
// Each resource can declare query parameters the backend list
// endpoints already accept (status, dates, search). Filters render
// as labelled controls in the FilterBar and are appended to the
// listPath query string. Only parameters the API is known to honour
// are declared here.

export const FILTER_DEFINITIONS = {
  "squad-player-coordination/players": [
    { name: "status", label: "Status", type: "select", options: ["active", "injured", "suspended", "departed"] },
    { name: "position", label: "Position", type: "text" },
    { name: "search", label: "Search", type: "text" },
  ],
  "squad-player-coordination/availability": [
    { name: "availabilityStatus", label: "Availability", type: "select", options: ["available", "unavailable", "restricted", "doubtful"] },
    { name: "sourceModule", label: "Source", type: "text" },
  ],
  "squad-player-coordination/selections": [
    { name: "status", label: "Status", type: "select", options: ["pending", "approved", "rejected"] },
    { name: "fixtureId", label: "Fixture ID", type: "text" },
  ],
  "fixture-matchweek-manager/fixtures": [
    { name: "status", label: "Status", type: "select", options: ["scheduled", "postponed", "cancelled", "played"] },
    { name: "competitionId", label: "Competition ID", type: "text" },
    { name: "from", label: "From date", type: "date" },
    { name: "to", label: "To date", type: "date" },
  ],
  "fixture-matchweek-manager/matchday-squads": [
    { name: "status", label: "Status", type: "select", options: ["selected", "bench", "excluded", "pending"] },
    { name: "approvalStatus", label: "Approval", type: "select", options: ["pending", "approved", "rejected"] },
  ],
  "injury-management-rehabilitation/injuries": [
    { name: "status", label: "Status", type: "select", options: ["open", "recovering", "rehabilitating", "returned", "closed"] },
    { name: "severity", label: "Severity", type: "select", options: ["minor", "moderate", "severe", "critical"] },
  ],
  "injury-management-rehabilitation/clearances": [
    { name: "status", label: "Status", type: "select", options: ["pending", "approved", "rejected", "cleared", "withheld"] },
  ],
  "suspension-player-eligibility-management/suspensions": [
    { name: "status", label: "Status", type: "select", options: ["active", "served", "overturned", "expired"] },
    { name: "competition", label: "Competition", type: "text" },
  ],
  "suspension-player-eligibility-management/eligibility-checks": [
    { name: "eligible", label: "Eligible", type: "select", options: ["true", "false"] },
  ],
  "coaching-training-management/sessions": [
    { name: "status", label: "Status", type: "select", options: ["scheduled", "completed", "cancelled"] },
    { name: "sessionDate", label: "Date", type: "date" },
  ],
  "coaching-training-management/attendance": [
    { name: "status", label: "Status", type: "select", options: ["present", "absent", "late", "excused"] },
  ],
  "tactical-strategy-decision-management/game-plans": [
    { name: "status", label: "Status", type: "select", options: ["draft", "pending", "approved", "archived"] },
  ],
  "tactical-strategy-decision-management/lineups": [
    { name: "status", label: "Status", type: "select", options: ["draft", "pending", "approved", "submitted"] },
  ],
  "player-performance-sports-science/training-loads": [
    { name: "status", label: "Status", type: "select", options: ["normal", "high", "very_high", "low"] },
  ],
  "player-performance-sports-science/workload-alerts": [
    { name: "status", label: "Status", type: "select", options: ["open", "acknowledged", "resolved"] },
  ],
  "contracts-transfers-registration/contracts": [
    { name: "status", label: "Status", type: "select", options: ["draft", "active", "expired", "terminated"] },
  ],
  "contracts-transfers-registration/transfers": [
    { name: "status", label: "Status", type: "select", options: ["pending", "approved", "completed", "cancelled"] },
  ],
  "finance-budgets-club-expenditure/budgets": [
    { name: "status", label: "Status", type: "select", options: ["draft", "pending", "approved", "active", "closed"] },
  ],
  "finance-budgets-club-expenditure/purchase-requests": [
    { name: "status", label: "Status", type: "select", options: ["draft", "submitted", "pending", "approved", "rejected", "paid"] },
  ],
  "recruitment-scouting-talent-identification/approvals": [
    { name: "status", label: "Status", type: "select", options: ["pending", "approved", "rejected"] },
  ],
  "medical-performance-coordination/clearance-requests": [
    { name: "status", label: "Status", type: "select", options: ["pending", "approved", "rejected", "requested"] },
  ],
  "staff-management-human-resources/leave-requests": [
    { name: "status", label: "Status", type: "select", options: ["pending", "approved", "rejected", "cancelled"] },
  ],
  "staff-management-human-resources/staff": [
    { name: "status", label: "Status", type: "select", options: ["active", "on_leave", "departed"] },
    { name: "departmentId", label: "Department ID", type: "text" },
  ],
};

export function getFilters(resourceKey) {
  return FILTER_DEFINITIONS[resourceKey] || [];
}
