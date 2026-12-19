// Filter definitions for the dedicated screens.
//
// Each resource can declare query parameters the backend list
// endpoints already accept. Every entry below was verified against
// the listQuerySchema in modules/features/*/schemas — status option
// lists are the exact backend enums, and only parameters the API is
// known to honour are declared. Unknown query keys are stripped by
// the backend Zod schemas, but we still avoid declaring them.
//
// Filter types: "select" (static options), "text", "date" and
// "entity" (dropdown populated from a real list endpoint, so users
// never paste UUIDs into a text box).

// Entity picker configs used by "entity" filters. They mirror the
// entity objects in form-definitions.js but are declared locally so
// this file stays dependency-free.
const ENT_FIXTURE = {
  module: "fixture-matchweek-manager",
  resource: "fixtures",
  labelTemplate: "{competitionName} · {opponent}",
};
const ENT_COMPETITION = {
  module: "fixture-matchweek-manager",
  resource: "competitions",
  labelKey: "name",
};
const ENT_MATCHWEEK = {
  module: "fixture-matchweek-manager",
  resource: "matchweeks",
  labelKey: "label",
};
const ENT_PLAYER = {
  module: "squad-player-coordination",
  resource: "players",
  labelKey: "fullName",
};
const ENT_GAME_PLAN = {
  module: "tactical-strategy-decision-management",
  resource: "game-plans",
  labelKey: "title",
};
const ENT_INJURY = {
  module: "injury-management-rehabilitation",
  resource: "injuries",
  labelTemplate: "{playerName} · {occurredOn}",
};
const ENT_ACADEMY_TEAM = {
  module: "academy-youth-development",
  resource: "teams",
  labelTemplate: "{name} · {ageGroup}",
};
const ENT_ACADEMY_PLAYER = {
  module: "academy-youth-development",
  resource: "players",
  labelTemplate: "{firstName} {lastName}",
};

function statusFilter(options) {
  return { name: "status", label: "Status", type: "select", options };
}
function entityFilter(name, label, entity) {
  return { name, label, type: "entity", entity };
}
function textFilter(name, label) {
  return { name, label, type: "text" };
}
function dateFilter(name, label) {
  return { name, label, type: "date" };
}

export const FILTER_DEFINITIONS = {
  // ------------------------------------------------------------------
  // Management
  // ------------------------------------------------------------------
  "club-command-centre/kpis": [
    statusFilter(["active", "archived"]),
    textFilter("metricKey", "Metric key"),
  ],
  "club-command-centre/notifications": [
    statusFilter(["unread", "read", "dismissed"]),
    { name: "severity", label: "Severity", type: "select", options: ["info", "warning", "critical"] },
  ],
  "club-command-centre/reports": [
    statusFilter(["requested", "generated", "failed"]),
    textFilter("reportType", "Report type"),
  ],
  "cross-department-dependency-engine/dependencies": [
    statusFilter(["waiting", "satisfied", "blocked"]),
  ],

  // ------------------------------------------------------------------
  // Squad
  // ------------------------------------------------------------------
  "squad-player-coordination/players": [
    statusFilter(["active", "on_loan", "inactive", "departed"]),
  ],
  "squad-player-coordination/squads": [
    statusFilter(["active", "archived"]),
  ],
  "squad-player-coordination/memberships": [
    statusFilter(["active", "ended"]),
  ],
  "squad-player-coordination/availability": [
    statusFilter(["current", "superseded"]),
  ],
  "squad-player-coordination/selections": [
    statusFilter(["proposed", "confirmed", "rejected"]),
  ],
  "squad-player-coordination/onboarding-tasks": [
    statusFilter(["open", "done", "blocked"]),
  ],

  // ------------------------------------------------------------------
  // Matchweek
  // ------------------------------------------------------------------
  "fixture-matchweek-manager/competitions": [
    statusFilter(["active", "completed"]),
    textFilter("season", "Season"),
    textFilter("search", "Search"),
  ],
  "fixture-matchweek-manager/fixtures": [
    statusFilter(["scheduled", "postponed", "played", "cancelled"]),
    entityFilter("competitionId", "Competition", ENT_COMPETITION),
    textFilter("search", "Search"),
  ],
  "fixture-matchweek-manager/matchweeks": [
    statusFilter(["planning", "active", "completed"]),
  ],
  "fixture-matchweek-manager/matchweek-tasks": [
    statusFilter(["open", "done", "blocked"]),
    entityFilter("matchweekId", "Matchweek", ENT_MATCHWEEK),
  ],
  "fixture-matchweek-manager/kickoff-changes": [
    statusFilter(["proposed", "confirmed", "rejected"]),
    entityFilter("fixtureId", "Fixture", ENT_FIXTURE),
  ],
  "fixture-matchweek-manager/matchday-squads": [
    statusFilter(["selected", "bench", "excluded"]),
    entityFilter("fixtureId", "Fixture", ENT_FIXTURE),
  ],
  "fixture-matchweek-manager/match-reports": [
    statusFilter(["draft", "final"]),
    entityFilter("fixtureId", "Fixture", ENT_FIXTURE),
  ],

  // ------------------------------------------------------------------
  // Medical
  // ------------------------------------------------------------------
  "injury-management-rehabilitation/injuries": [
    statusFilter(["reported", "assessing", "rehabilitating", "modified_training", "recovered"]),
    entityFilter("playerId", "Player", ENT_PLAYER),
  ],
  "injury-management-rehabilitation/assessments": [
    statusFilter(["scheduled", "completed", "cancelled"]),
  ],
  "injury-management-rehabilitation/treatment-plans": [
    statusFilter(["draft", "active", "completed"]),
  ],
  "injury-management-rehabilitation/rehab-plans": [
    statusFilter(["draft", "active", "completed"]),
  ],
  "injury-management-rehabilitation/clearances": [
    statusFilter(["pending", "cleared", "withheld"]),
  ],
  "injury-management-rehabilitation/training-restrictions": [
    statusFilter(["active", "lifted"]),
  ],
  "medical-performance-coordination/clearance-requests": [
    statusFilter(["requested", "scheduled", "completed", "cancelled"]),
  ],
  "medical-performance-coordination/appointments": [
    statusFilter(["scheduled", "completed", "cancelled", "no_show"]),
  ],

  // ------------------------------------------------------------------
  // Eligibility
  // ------------------------------------------------------------------
  "suspension-player-eligibility-management/suspensions": [
    statusFilter(["pending", "active", "served", "overturned"]),
  ],
  "suspension-player-eligibility-management/appeals": [
    statusFilter(["open", "upheld", "rejected"]),
  ],
  "suspension-player-eligibility-management/eligibility-checks": [
    statusFilter(["eligible", "ineligible", "warning"]),
  ],
  "suspension-player-eligibility-management/squad-alerts": [
    statusFilter(["open", "acknowledged", "resolved"]),
  ],
  "match-officials-competition-administration/eligibility-checks": [
    statusFilter(["pending", "eligible", "ineligible"]),
  ],
  "match-officials-competition-administration/disciplinary-notices": [
    statusFilter(["received", "acknowledged", "appealed", "closed"]),
  ],

  // ------------------------------------------------------------------
  // Training
  // ------------------------------------------------------------------
  "coaching-training-management/sessions": [
    statusFilter(["planned", "completed", "cancelled"]),
    dateFilter("from", "From"),
    dateFilter("to", "To"),
  ],
  "coaching-training-management/session-plans": [
    statusFilter(["draft", "approved"]),
  ],
  "coaching-training-management/drills": [
    statusFilter(["active", "retired"]),
  ],
  "coaching-training-management/attendance": [
    statusFilter(["expected", "present", "absent", "late", "excused"]),
  ],
  "coaching-training-management/training-groups": [
    statusFilter(["active", "archived"]),
  ],
  "coaching-training-management/coach-assignments": [
    statusFilter(["assigned", "confirmed", "declined"]),
  ],
  "coaching-training-management/development-objectives": [
    statusFilter(["active", "achieved", "dropped"]),
  ],
  "coaching-training-management/training-programmes": [
    statusFilter(["draft", "active", "completed"]),
  ],

  // ------------------------------------------------------------------
  // Tactics
  // ------------------------------------------------------------------
  "tactical-strategy-decision-management/game-plans": [
    statusFilter(["draft", "approved", "archived"]),
    entityFilter("fixtureId", "Fixture", ENT_FIXTURE),
    textFilter("search", "Search"),
  ],
  "tactical-strategy-decision-management/formations": [
    statusFilter(["active", "retired"]),
    textFilter("search", "Search"),
  ],
  "tactical-strategy-decision-management/lineups": [
    statusFilter(["draft", "confirmed"]),
    entityFilter("gamePlanId", "Game plan", ENT_GAME_PLAN),
  ],
  "tactical-strategy-decision-management/opposition-analyses": [
    entityFilter("fixtureId", "Fixture", ENT_FIXTURE),
    textFilter("search", "Search"),
  ],
  "tactical-strategy-decision-management/player-roles": [
    entityFilter("gamePlanId", "Game plan", ENT_GAME_PLAN),
    entityFilter("playerId", "Player", ENT_PLAYER),
    textFilter("role", "Role"),
  ],
  "tactical-strategy-decision-management/set-pieces": [
    textFilter("setPieceType", "Set piece type"),
    textFilter("search", "Search"),
  ],
  "tactical-strategy-decision-management/video-sessions": [
    statusFilter(["planned", "held"]),
    textFilter("search", "Search"),
  ],
  "tactical-strategy-decision-management/decisions": [
    statusFilter(["proposed", "approved", "rejected", "superseded"]),
    textFilter("search", "Search"),
  ],

  // ------------------------------------------------------------------
  // Performance
  // ------------------------------------------------------------------
  "player-performance-sports-science/gps-imports": [
    statusFilter(["pending", "processed", "failed"]),
  ],
  "player-performance-sports-science/workload-alerts": [
    statusFilter(["open", "acknowledged", "resolved"]),
  ],
  "player-performance-sports-science/fitness-tests": [
    statusFilter(["planned", "completed", "cancelled"]),
  ],
  "player-performance-sports-science/programmes": [
    statusFilter(["draft", "active", "completed"]),
  ],
  "player-performance-sports-science/objectives": [
    statusFilter(["active", "achieved", "dropped"]),
  ],
  "player-performance-sports-science/review-meetings": [
    statusFilter(["scheduled", "held"]),
  ],
  "player-performance-sports-science/recovery-activities": [
    statusFilter(["scheduled", "done", "skipped"]),
  ],

  // ------------------------------------------------------------------
  // Player relations
  // ------------------------------------------------------------------
  "player-relations-management/meetings": [
    statusFilter(["scheduled", "held", "cancelled"]),
  ],
  "player-relations-management/feedback-sessions": [
    statusFilter(["scheduled", "held"]),
  ],
  "player-relations-management/concerns-requests": [
    statusFilter(["open", "in_progress", "resolved"]),
  ],
  "player-relations-management/grievances": [
    statusFilter(["received", "under_review", "resolved", "closed"]),
  ],
  "player-discipline-fines-behaviour-management/incidents": [
    statusFilter(["reported", "under_review", "sanction_proposed", "closed"]),
  ],
  "player-discipline-fines-behaviour-management/sanctions": [
    statusFilter(["proposed", "approved", "notified", "paid", "disputed", "waived"]),
  ],
  "player-welfare-personal-support/check-ins": [
    statusFilter(["scheduled", "completed", "missed"]),
  ],
  "player-welfare-personal-support/support-requests": [
    statusFilter(["received", "assigned", "in_progress", "closed"]),
  ],
  "player-pr-personal-branding-reputation/media-requests": [
    statusFilter(["received", "approved", "declined", "scheduled", "completed"]),
  ],
  "player-pr-personal-branding-reputation/content-calendar": [
    statusFilter(["idea", "drafted", "approved", "published"]),
  ],

  // ------------------------------------------------------------------
  // Contracts & recruitment
  // ------------------------------------------------------------------
  "contracts-transfers-registration/contracts": [
    statusFilter(["draft", "approved", "active", "expired"]),
  ],
  "contracts-transfers-registration/renewals": [
    statusFilter(["open", "agreed", "declined"]),
  ],
  "contracts-transfers-registration/loans": [
    statusFilter(["proposed", "active", "ended"]),
  ],
  "contracts-transfers-registration/transfers": [
    statusFilter(["negotiating", "approved", "completed", "cancelled"]),
  ],
  "contracts-transfers-registration/registrations": [
    statusFilter(["pending", "submitted", "registered", "rejected"]),
  ],
  "contracts-transfers-registration/transfer-windows": [
    statusFilter(["upcoming", "open", "closed"]),
  ],
  "contracts-transfers-registration/agents": [
    statusFilter(["active", "inactive"]),
  ],
  "contracts-transfers-registration/obligations": [
    statusFilter(["pending", "met", "lapsed"]),
  ],
  "contracts-transfers-registration/work-permits": [
    statusFilter(["pending", "granted", "refused", "expired"]),
  ],
  "recruitment-scouting-talent-identification/scouting-assignments": [
    statusFilter(["assigned", "completed", "cancelled"]),
  ],
  "recruitment-scouting-talent-identification/targets": [
    statusFilter(["discovered", "monitoring", "shortlisted", "rejected", "signed"]),
  ],
  "recruitment-scouting-talent-identification/scouting-reports": [
    statusFilter(["draft", "submitted"]),
  ],
  "recruitment-scouting-talent-identification/shortlists": [
    statusFilter(["open", "closed"]),
  ],
  "recruitment-scouting-talent-identification/meetings": [
    statusFilter(["scheduled", "held", "cancelled"]),
  ],
  "recruitment-scouting-talent-identification/approvals": [
    statusFilter(["pending", "approved", "rejected"]),
  ],
  "recruitment-scouting-talent-identification/trials": [
    statusFilter(["planned", "active", "completed"]),
  ],
  "recruitment-scouting-talent-identification/due-diligence": [
    statusFilter(["open", "cleared", "flagged"]),
  ],
  "recruitment-scouting-talent-identification/medical-requests": [
    statusFilter(["requested", "scheduled", "completed"]),
  ],
  "recruitment-scouting-talent-identification/reports": [
    statusFilter(["requested", "ready"]),
  ],

  // ------------------------------------------------------------------
  // Club operations
  // ------------------------------------------------------------------
  "travel-logistics-management/trips": [
    statusFilter(["planning", "confirmed", "in_progress", "completed", "cancelled"]),
  ],
  "travel-logistics-management/itineraries": [
    statusFilter(["draft", "published"]),
  ],
  "travel-logistics-management/bookings": [
    statusFilter(["requested", "confirmed", "cancelled"]),
  ],
  "travel-logistics-management/traveller-manifest": [
    statusFilter(["confirmed", "cancelled"]),
  ],
  "travel-logistics-management/transfers": [
    statusFilter(["requested", "confirmed", "done"]),
  ],
  "travel-logistics-management/equipment-shipments": [
    statusFilter(["packed", "in_transit", "delivered"]),
  ],
  "travel-logistics-management/travel-documents": [
    statusFilter(["pending", "verified", "missing"]),
  ],
  "travel-logistics-management/disruptions": [
    statusFilter(["open", "mitigating", "resolved"]),
  ],
  "travel-accommodation-relocation/accommodations": [
    statusFilter(["active", "inactive"]),
  ],
  "travel-accommodation-relocation/reservations": [
    statusFilter(["requested", "confirmed", "cancelled"]),
  ],
  "kit-equipment-management/items": [
    statusFilter(["in_stock", "issued", "repair", "retired"]),
  ],
  "kit-equipment-management/matchday-kit-plans": [
    statusFilter(["draft", "confirmed", "packed"]),
  ],
  "facilities-infrastructure-maintenance/facilities": [
    statusFilter(["operational", "limited", "closed"]),
  ],
  "facilities-infrastructure-maintenance/bookings": [
    statusFilter(["requested", "confirmed", "cancelled"]),
  ],
  "facilities-infrastructure-maintenance/repair-requests": [
    statusFilter(["open", "assigned", "in_progress", "resolved"]),
  ],
  "matchday-operations-incident-centre/matchday-plans": [
    statusFilter(["draft", "approved", "live", "closed"]),
  ],
  "matchday-operations-incident-centre/checklist-items": [
    statusFilter(["open", "done", "blocked"]),
  ],
  "matchday-operations-incident-centre/incidents": [
    statusFilter(["reported", "triaged", "resolved"]),
  ],
  "nutrition-catering-management/menus": [
    statusFilter(["draft", "approved", "retired"]),
  ],
  "nutrition-catering-management/meal-plans": [
    statusFilter(["draft", "confirmed", "served"]),
  ],
  "nutrition-catering-management/matchday-catering": [
    statusFilter(["planned", "confirmed", "served"]),
  ],

  // ------------------------------------------------------------------
  // People & academy
  // ------------------------------------------------------------------
  "staff-management-human-resources/staff": [
    statusFilter(["active", "on_leave", "left"]),
  ],
  "staff-management-human-resources/contracts": [
    statusFilter(["draft", "active", "ended"]),
  ],
  "staff-management-human-resources/leave-requests": [
    statusFilter(["requested", "approved", "rejected", "cancelled"]),
  ],
  "staff-management-human-resources/performance-reviews": [
    statusFilter(["scheduled", "held"]),
  ],
  "staff-management-human-resources/onboarding-tasks": [
    statusFilter(["open", "done"]),
  ],
  "academy-youth-development/players": [
    statusFilter(["active", "inactive", "trial", "withdrawn", "graduated"]),
    textFilter("ageGroup", "Age group"),
    entityFilter("teamId", "Team", ENT_ACADEMY_TEAM),
    textFilter("search", "Search"),
  ],
  "academy-youth-development/teams": [
    textFilter("ageGroup", "Age group"),
    textFilter("season", "Season"),
    textFilter("search", "Search"),
  ],
  "academy-youth-development/coaches": [
    textFilter("search", "Search"),
  ],
  "academy-youth-development/training-sessions": [
    statusFilter(["scheduled", "in_progress", "completed", "cancelled"]),
    entityFilter("teamId", "Team", ENT_ACADEMY_TEAM),
    dateFilter("from", "From"),
    dateFilter("to", "To"),
  ],
  "academy-youth-development/attendance": [
    statusFilter(["present", "absent", "late", "excused"]),
    entityFilter("sessionId", "Session", {
      module: "academy-youth-development",
      resource: "training-sessions",
      labelTemplate: "{title} · {sessionDate}",
    }),
    entityFilter("teamId", "Team", ENT_ACADEMY_TEAM),
    entityFilter("playerId", "Player", ENT_ACADEMY_PLAYER),
  ],
  "academy-youth-development/pathways": [
    textFilter("search", "Search"),
  ],
  "academy-youth-development/registrations": [
    statusFilter(["draft", "submitted", "approved", "rejected", "expired"]),
    entityFilter("playerId", "Player", ENT_ACADEMY_PLAYER),
    textFilter("season", "Season"),
  ],
  "team-culture-social-activities-team-bonding/events": [
    statusFilter(["planned", "confirmed", "completed", "cancelled"]),
    dateFilter("from", "From"),
    dateFilter("to", "To"),
  ],

  // ------------------------------------------------------------------
  // Finance
  // ------------------------------------------------------------------
  "finance-budgets-club-expenditure/budgets": [
    statusFilter(["draft", "approved", "closed"]),
  ],
  "finance-budgets-club-expenditure/purchase-requests": [
    statusFilter(["submitted", "approved", "rejected", "ordered"]),
  ],
  "finance-budgets-club-expenditure/suppliers": [
    statusFilter(["active", "inactive"]),
  ],
  "finance-budgets-club-expenditure/invoices": [
    statusFilter(["received", "approved", "paid", "disputed"]),
  ],
  "finance-budgets-club-expenditure/expense-reports": [
    statusFilter(["draft", "submitted", "approved", "reimbursed"]),
  ],
  "finance-budgets-club-expenditure/financial-reports": [
    statusFilter(["requested", "generated"]),
  ],

  // ------------------------------------------------------------------
  // Governance
  // ------------------------------------------------------------------
  "club-structure-hierarchy-governance/organisation-units": [
    statusFilter(["active", "archived"]),
  ],
  "club-structure-hierarchy-governance/roles": [
    statusFilter(["active", "retired"]),
  ],
  "club-structure-hierarchy-governance/role-assignments": [
    statusFilter(["active", "ended"]),
  ],
  "club-structure-hierarchy-governance/board-reports": [
    statusFilter(["draft", "final"]),
  ],
  "club-ethics-conduct-compliance/policies": [
    statusFilter(["draft", "active", "retired"]),
  ],
  "club-ethics-conduct-compliance/declarations": [
    statusFilter(["submitted", "under_review", "cleared", "escalated"]),
  ],
  "club-ethics-conduct-compliance/investigations": [
    statusFilter(["open", "in_progress", "closed"]),
  ],
  "club-ethics-conduct-compliance/audits": [
    statusFilter(["planned", "in_progress", "complete"]),
  ],
  "security-safety-risk-management/risks": [
    statusFilter(["open", "mitigated", "closed"]),
  ],
  "security-safety-risk-management/access-passes": [
    statusFilter(["requested", "approved", "revoked"]),
  ],

  // ------------------------------------------------------------------
  // Media
  // ------------------------------------------------------------------
  "media-marketing-club-communications/content-items": [
    statusFilter(["draft", "approved", "published"]),
  ],
  "media-marketing-club-communications/calendar-entries": [
    statusFilter(["planned", "done", "cancelled"]),
  ],
  "media-marketing-club-communications/campaigns": [
    statusFilter(["draft", "approved", "active", "ended"]),
  ],
  "media-marketing-club-communications/interviews": [
    statusFilter(["requested", "confirmed", "completed"]),
  ],
  "media-marketing-club-communications/production-requests": [
    statusFilter(["requested", "assigned", "delivered"]),
  ],
  "media-marketing-club-communications/crisis-cases": [
    statusFilter(["open", "contained", "closed"]),
  ],
  "media-marketing-club-communications/performance-reports": [
    statusFilter(["requested", "ready"]),
  ],
  "media-communications-management/media-requests": [
    statusFilter(["received", "approved", "declined"]),
  ],
  "media-communications-management/press-conferences": [
    statusFilter(["scheduled", "held", "cancelled"]),
  ],
  "media-communications-management/accreditations": [
    statusFilter(["applied", "approved", "declined"]),
  ],
  "media-communications-management/statements": [
    statusFilter(["draft", "legal_review", "approved", "released"]),
  ],

  // ------------------------------------------------------------------
  // Intelligence
  // ------------------------------------------------------------------
  "ai-football-operations-intelligence/agents": [
    statusFilter(["disabled", "enabled"]),
  ],
  "ai-football-operations-intelligence/queries": [
    statusFilter(["received", "answered", "refused"]),
  ],
  "ai-football-operations-intelligence/suggestions": [
    statusFilter(["proposed", "accepted", "rejected"]),
  ],
  "ai-football-operations-intelligence/briefings": [
    statusFilter(["requested", "ready"]),
  ],
  "ai-manager-automation/automation-rules": [
    statusFilter(["draft", "approved", "enabled", "disabled"]),
  ],
  "ai-manager-automation/workflow-runs": [
    statusFilter(["queued", "running", "awaiting_approval", "completed", "failed"]),
  ],
  "ai-manager-automation/proposed-actions": [
    statusFilter(["proposed", "approved", "rejected"]),
  ],
  "season-planning-long-term-strategy/seasons": [
    statusFilter(["planning", "active", "closed"]),
  ],
  "season-planning-long-term-strategy/objectives": [
    statusFilter(["draft", "approved", "achieved", "missed"]),
  ],
  "season-planning-long-term-strategy/squad-plans": [
    statusFilter(["draft", "approved"]),
  ],
  "season-planning-long-term-strategy/reviews": [
    statusFilter(["scheduled", "completed"]),
  ],
  "season-planning-long-term-strategy/initiatives": [
    statusFilter(["proposed", "active", "completed"]),
  ],

  // ------------------------------------------------------------------
  // Administration
  // ------------------------------------------------------------------
  "communication-internal-collaboration/announcements": [
    statusFilter(["draft", "approved", "published"]),
  ],
  "communication-internal-collaboration/message-threads": [
    statusFilter(["open", "closed"]),
  ],
  "communication-internal-collaboration/meetings": [
    statusFilter(["scheduled", "held", "cancelled"]),
  ],
  "communication-internal-collaboration/action-items": [
    statusFilter(["open", "done", "cancelled"]),
  ],
  "communication-internal-collaboration/shared-documents": [
    statusFilter(["active", "archived"]),
  ],
  "communication-internal-collaboration/acknowledgements": [
    statusFilter(["pending", "acknowledged"]),
  ],
  "club-knowledge-standard-operating-procedures/documents": [
    statusFilter(["draft", "in_review", "published", "retired"]),
  ],
  "club-knowledge-standard-operating-procedures/procedures": [
    statusFilter(["draft", "active", "retired"]),
  ],
  "club-knowledge-standard-operating-procedures/checklists": [
    statusFilter(["draft", "active", "retired"]),
  ],
  "club-knowledge-standard-operating-procedures/templates": [
    statusFilter(["draft", "active", "retired"]),
  ],
};

export function getFilters(resourceKey) {
  return FILTER_DEFINITIONS[resourceKey] || [];
}
