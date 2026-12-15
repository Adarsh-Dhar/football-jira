// Workflow action definitions.
//
// Each entry maps a "<moduleId>/<resourceId>" key to the dedicated
// backend endpoints the UI may call. Paths use ":id" which is replaced
// with the record id. `pendingStatuses` lists the record statuses (or
// approvalStatus values) for which the actions are offered; anything
// else renders read-only. Every path below was verified against the
// route files in modules/features/*/routes.
//
// `actions` is a list of buttons rendered on pending records:
//   key            stable identifier
//   label          button text
//   path           endpoint path (:id placeholder)
//   method         HTTP method (default POST)
//   danger         renders a destructive-style confirm
//   acceptsReason  collects an optional reason in the confirm dialog
//   confirm        optional custom confirmation copy

function approveReject(moduleId, resourceId, label, pendingStatuses, options = {}) {
  const base = `/modules/${moduleId}/${resourceId}/:id`;
  const actions = [
    {
      key: "approve",
      label: options.approveLabel || "Approve",
      path: `${base}/${options.approveAction || "approve"}`,
      method: "POST",
      confirm: options.approveConfirm,
    },
  ];
  if (options.rejectAction !== null) {
    actions.push({
      key: "reject",
      label: options.rejectLabel || "Reject",
      path: `${base}/${options.rejectAction || "reject"}`,
      method: "POST",
      danger: true,
      acceptsReason: options.rejectAcceptsReason !== false,
      confirm: options.rejectConfirm,
    });
  }
  return { label, pendingStatuses, actions };
}

function singleAction(moduleId, resourceId, label, actionKey, pendingStatuses, options = {}) {
  return {
    label,
    pendingStatuses,
    actions: [
      {
        key: actionKey,
        label: options.buttonLabel || actionKey.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase()),
        path: `/modules/${moduleId}/${resourceId}/:id/${actionKey}`,
        method: "POST",
        danger: Boolean(options.danger),
        acceptsReason: Boolean(options.acceptsReason),
        confirm: options.confirm,
      },
    ],
  };
}

export const ACTION_DEFINITIONS = {
  // Squad
  "squad-player-coordination/selections": approveReject(
    "squad-player-coordination", "selections", "Squad selection",
    ["proposed", "pending", "pending_approval", "submitted"],
  ),

  // Matchweek
  "fixture-matchweek-manager/matchday-squads": approveReject(
    "fixture-matchweek-manager", "matchday-squads", "Matchday squad",
    ["pending", "pending_approval", "submitted", "proposed", "draft"],
  ),

  // Medical
  "injury-management-rehabilitation/clearances": approveReject(
    "injury-management-rehabilitation", "clearances", "Medical clearance",
    ["pending", "pending_approval", "requested"],
  ),
  "medical-performance-coordination/clearance-requests": approveReject(
    "medical-performance-coordination", "clearance-requests", "Medical clearance request",
    ["requested", "pending", "pending_approval", "submitted"],
  ),

  // Eligibility
  "suspension-player-eligibility-management/threshold-rules": approveReject(
    "suspension-player-eligibility-management", "threshold-rules", "Threshold rule",
    ["draft", "pending", "proposed"],
  ),
  "suspension-player-eligibility-management/internal-restrictions": approveReject(
    "suspension-player-eligibility-management", "internal-restrictions", "Internal restriction",
    ["pending", "requested", "draft", "proposed"],
  ),

  // Training & tactics
  "coaching-training-management/session-plans": approveReject(
    "coaching-training-management", "session-plans", "Training plan",
    ["draft", "pending", "submitted"],
  ),
  "tactical-strategy-decision-management/game-plans": approveReject(
    "tactical-strategy-decision-management", "game-plans", "Game plan",
    ["draft", "pending", "submitted"],
  ),
  "tactical-strategy-decision-management/lineups": approveReject(
    "tactical-strategy-decision-management", "lineups", "Lineup",
    ["draft", "pending", "submitted"],
  ),
  "tactical-strategy-decision-management/decisions": approveReject(
    "tactical-strategy-decision-management", "decisions", "Decision",
    ["proposed", "pending", "draft"],
  ),

  // Contracts & recruitment
  "contracts-transfers-registration/contracts": approveReject(
    "contracts-transfers-registration", "contracts", "Contract",
    ["draft", "pending", "pending_approval", "submitted"],
    { rejectAction: null },
  ),
  "contracts-transfers-registration/transfers": approveReject(
    "contracts-transfers-registration", "transfers", "Transfer",
    ["negotiating", "pending", "pending_approval", "submitted"],
    { rejectAction: null },
  ),
  "contracts-transfers-registration/registrations": singleAction(
    "contracts-transfers-registration", "registrations", "Registration", "submit",
    ["pending", "draft"],
    { buttonLabel: "Submit" },
  ),
  "recruitment-scouting-talent-identification/approvals": approveReject(
    "recruitment-scouting-talent-identification", "approvals", "Recruitment approval",
    ["pending", "pending_approval", "submitted"],
  ),
  "recruitment-scouting-talent-identification/scouting-assignments": singleAction(
    "recruitment-scouting-talent-identification", "scouting-assignments", "Scouting assignment", "complete",
    ["assigned", "in_progress", "open"],
    { buttonLabel: "Mark complete" },
  ),
  "recruitment-scouting-talent-identification/scouting-reports": singleAction(
    "recruitment-scouting-talent-identification", "scouting-reports", "Scouting report", "submit",
    ["draft"],
    { buttonLabel: "Submit" },
  ),

  // Finance
  "finance-budgets-club-expenditure/budgets": approveReject(
    "finance-budgets-club-expenditure", "budgets", "Budget",
    ["draft", "pending", "pending_approval", "submitted"],
  ),
  "finance-budgets-club-expenditure/purchase-requests": approveReject(
    "finance-budgets-club-expenditure", "purchase-requests", "Purchase request",
    ["submitted", "pending", "pending_approval"],
  ),
  "finance-budgets-club-expenditure/expense-reports": approveReject(
    "finance-budgets-club-expenditure", "expense-reports", "Expense report",
    ["submitted", "draft", "pending"],
  ),
  "finance-budgets-club-expenditure/invoices": approveReject(
    "finance-budgets-club-expenditure", "invoices", "Invoice",
    ["received", "pending", "pending_approval"],
  ),

  // Staff HR
  "staff-management-human-resources/leave-requests": approveReject(
    "staff-management-human-resources", "leave-requests", "Leave request",
    ["requested", "pending", "pending_approval", "submitted"],
  ),
  "staff-management-human-resources/department-transfers": approveReject(
    "staff-management-human-resources", "department-transfers", "Department transfer",
    ["requested", "pending", "pending_approval"],
  ),

  // Nutrition
  "nutrition-catering-management/menus": approveReject(
    "nutrition-catering-management", "menus", "Menu",
    ["draft", "pending", "submitted"],
  ),
  "nutrition-catering-management/supplement-approvals": approveReject(
    "nutrition-catering-management", "supplement-approvals", "Supplement approval",
    ["requested", "pending", "submitted"],
  ),

  // Club operations
  "facilities-infrastructure-maintenance/bookings": approveReject(
    "facilities-infrastructure-maintenance", "bookings", "Facility booking",
    ["requested", "pending", "pending_approval"],
  ),
  "kit-equipment-management/orders": approveReject(
    "kit-equipment-management", "orders", "Kit order",
    ["requested", "pending", "pending_approval"],
  ),
  "matchday-operations-incident-centre/matchday-plans": approveReject(
    "matchday-operations-incident-centre", "matchday-plans", "Matchday plan",
    ["draft", "pending", "submitted"],
    { rejectAction: null },
  ),
  "matchday-operations-incident-centre/emergency-procedures": approveReject(
    "matchday-operations-incident-centre", "emergency-procedures", "Emergency procedure",
    ["draft", "pending"],
    { rejectAction: null },
  ),
  "matchday-operations-incident-centre/checklist-items": singleAction(
    "matchday-operations-incident-centre", "checklist-items", "Checklist item", "complete",
    ["open", "blocked", "pending"],
    { buttonLabel: "Mark complete" },
  ),
  "matchday-operations-incident-centre/incidents": singleAction(
    "matchday-operations-incident-centre", "incidents", "Matchday incident", "resolve",
    ["reported", "triaged", "open"],
    { buttonLabel: "Resolve" },
  ),
  "travel-accommodation-relocation/reservations": approveReject(
    "travel-accommodation-relocation", "reservations", "Reservation",
    ["requested", "pending", "pending_approval"],
  ),
  "travel-logistics-management/travel-safety-plans": approveReject(
    "travel-logistics-management", "travel-safety-plans", "Travel safety plan",
    ["draft", "pending", "submitted"],
  ),

  // Governance, media & communication
  "club-ethics-conduct-compliance/policies": approveReject(
    "club-ethics-conduct-compliance", "policies", "Club policy",
    ["draft", "pending", "in_review", "submitted"],
  ),
  "club-ethics-conduct-compliance/gifts-hospitality": approveReject(
    "club-ethics-conduct-compliance", "gifts-hospitality", "Gift / hospitality disclosure",
    ["disclosed", "pending", "submitted"],
  ),
  "club-knowledge-standard-operating-procedures/documents": approveReject(
    "club-knowledge-standard-operating-procedures", "documents", "Club document",
    ["in_review", "draft", "pending", "submitted"],
  ),
  "club-knowledge-standard-operating-procedures/procedures": approveReject(
    "club-knowledge-standard-operating-procedures", "procedures", "SOP procedure",
    ["draft", "pending", "submitted"],
  ),
  "club-structure-hierarchy-governance/policies": approveReject(
    "club-structure-hierarchy-governance", "policies", "Governance policy",
    ["draft", "pending", "submitted"],
  ),
  "club-structure-hierarchy-governance/delegations": approveReject(
    "club-structure-hierarchy-governance", "delegations", "Delegation",
    ["pending", "requested", "draft", "submitted"],
  ),
  "communication-internal-collaboration/announcements": {
    label: "Announcement",
    pendingStatuses: ["draft", "pending", "submitted", "approved"],
    actions: [
      { key: "approve", label: "Approve", path: "/modules/communication-internal-collaboration/announcements/:id/approve", method: "POST", statuses: ["draft", "pending", "submitted"] },
      { key: "publish", label: "Publish", path: "/modules/communication-internal-collaboration/announcements/:id/publish", method: "POST", statuses: ["approved"] },
    ],
  },
  "communication-internal-collaboration/acknowledgements": singleAction(
    "communication-internal-collaboration", "acknowledgements", "Acknowledgement", "acknowledge",
    ["pending"],
    { buttonLabel: "Acknowledge" },
  ),
  "communication-internal-collaboration/action-items": singleAction(
    "communication-internal-collaboration", "action-items", "Action item", "complete",
    ["open", "pending"],
    { buttonLabel: "Mark complete" },
  ),
  "communication-internal-collaboration/escalations": singleAction(
    "communication-internal-collaboration", "escalations", "Escalation", "resolve",
    ["open", "acknowledged"],
    { buttonLabel: "Resolve" },
  ),
  "cross-department-dependency-engine/dependencies": singleAction(
    "cross-department-dependency-engine", "dependencies", "Dependency", "resolve",
    ["open", "pending"],
    { buttonLabel: "Resolve" },
  ),
  "club-events-hospitality-community-engagement/appearances": approveReject(
    "club-events-hospitality-community-engagement", "appearances", "Appearance request",
    ["requested", "pending", "submitted"],
  ),

  // Match officials
  "match-officials-competition-administration/competition-rules": approveReject(
    "match-officials-competition-administration", "competition-rules", "Competition rule",
    ["draft", "pending", "submitted"],
  ),

  // Media
  "media-communications-management/accreditations": approveReject(
    "media-communications-management", "accreditations", "Accreditation",
    ["applied", "pending", "submitted"],
    { rejectAction: null },
  ),
  "media-communications-management/media-requests": approveReject(
    "media-communications-management", "media-requests", "Media request",
    ["received", "pending", "submitted"],
    { rejectAction: null },
  ),
  "media-communications-management/statements": approveReject(
    "media-communications-management", "statements", "Statement",
    ["draft", "legal_review", "pending"],
    { rejectAction: null },
  ),
  "media-marketing-club-communications/approvals": approveReject(
    "media-marketing-club-communications", "approvals", "Content approval",
    ["pending", "pending_approval", "submitted"],
  ),
  "media-marketing-club-communications/campaigns": approveReject(
    "media-marketing-club-communications", "campaigns", "Campaign",
    ["draft", "pending", "submitted"],
    { rejectAction: null },
  ),
  "media-marketing-club-communications/content-items": {
    label: "Content item",
    pendingStatuses: ["draft", "pending", "submitted", "approved"],
    actions: [
      { key: "approve", label: "Approve", path: "/modules/media-marketing-club-communications/content-items/:id/approve", method: "POST", statuses: ["draft", "pending", "submitted"] },
      { key: "publish", label: "Publish", path: "/modules/media-marketing-club-communications/content-items/:id/publish", method: "POST", statuses: ["approved"] },
    ],
  },
  "media-marketing-club-communications/crisis-cases": singleAction(
    "media-marketing-club-communications", "crisis-cases", "Crisis case", "resolve",
    ["open", "contained"],
    { buttonLabel: "Resolve" },
  ),

  // Player relations / discipline / PR
  "player-discipline-fines-behaviour-management/appeals": approveReject(
    "player-discipline-fines-behaviour-management", "appeals", "Discipline appeal",
    ["submitted", "under_review", "pending"],
  ),
  "player-discipline-fines-behaviour-management/exemptions": approveReject(
    "player-discipline-fines-behaviour-management", "exemptions", "Fine exemption",
    ["requested", "pending", "submitted"],
  ),
  "player-discipline-fines-behaviour-management/policies": approveReject(
    "player-discipline-fines-behaviour-management", "policies", "Discipline policy",
    ["draft", "pending", "submitted"],
  ),
  "player-discipline-fines-behaviour-management/sanctions": approveReject(
    "player-discipline-fines-behaviour-management", "sanctions", "Sanction",
    ["proposed", "pending", "submitted"],
  ),
  "player-pr-personal-branding-reputation/content-calendar": approveReject(
    "player-pr-personal-branding-reputation", "content-calendar", "Content calendar entry",
    ["idea", "drafted", "pending", "submitted"],
  ),
  "player-pr-personal-branding-reputation/media-requests": approveReject(
    "player-pr-personal-branding-reputation", "media-requests", "Player media request",
    ["received", "pending", "submitted"],
  ),
  "player-pr-personal-branding-reputation/statements": approveReject(
    "player-pr-personal-branding-reputation", "statements", "Player statement",
    ["draft", "legal_review", "pending"],
  ),

  // Season planning
  "season-planning-long-term-strategy/budget-plans": approveReject(
    "season-planning-long-term-strategy", "budget-plans", "Season budget plan",
    ["draft", "pending", "submitted"],
    { rejectAction: null },
  ),
  "season-planning-long-term-strategy/objectives": approveReject(
    "season-planning-long-term-strategy", "objectives", "Season objective",
    ["draft", "pending", "submitted"],
    { rejectAction: null },
  ),
  "season-planning-long-term-strategy/squad-plans": approveReject(
    "season-planning-long-term-strategy", "squad-plans", "Squad plan",
    ["draft", "pending", "submitted"],
    { rejectAction: null },
  ),
  "season-planning-long-term-strategy/reviews": singleAction(
    "season-planning-long-term-strategy", "reviews", "Season review", "complete",
    ["scheduled", "open", "in_progress"],
    { buttonLabel: "Mark complete" },
  ),

  // Security & safety
  "security-safety-risk-management/access-passes": approveReject(
    "security-safety-risk-management", "access-passes", "Access pass",
    ["requested", "pending", "submitted"],
    { rejectAction: null },
  ),
  "security-safety-risk-management/incidents": singleAction(
    "security-safety-risk-management", "incidents", "Security incident", "resolve",
    ["reported", "investigating", "open"],
    { buttonLabel: "Resolve" },
  ),
  "security-safety-risk-management/procedures": approveReject(
    "security-safety-risk-management", "procedures", "Security procedure",
    ["draft", "pending", "submitted"],
    { rejectAction: null },
  ),
  "security-safety-risk-management/security-plans": approveReject(
    "security-safety-risk-management", "security-plans", "Security plan",
    ["draft", "pending", "submitted"],
    { rejectAction: null },
  ),

  // AI
  "ai-football-operations-intelligence/suggestions": {
    label: "AI suggestion",
    pendingStatuses: ["proposed", "pending", "submitted"],
    actions: [
      { key: "accept", label: "Accept", path: "/modules/ai-football-operations-intelligence/suggestions/:id/accept", method: "POST" },
      { key: "reject", label: "Reject", path: "/modules/ai-football-operations-intelligence/suggestions/:id/reject", method: "POST", danger: true, acceptsReason: true },
    ],
  },
  "ai-manager-automation/automation-rules": approveReject(
    "ai-manager-automation", "automation-rules", "Automation rule",
    ["draft", "pending", "submitted"],
    { rejectAction: null },
  ),
  "ai-manager-automation/proposed-actions": approveReject(
    "ai-manager-automation", "proposed-actions", "Proposed action",
    ["proposed", "pending", "submitted"],
  ),

  // Change impact
  "change-impact-engine/rules": approveReject(
    "change-impact-engine", "rules", "Impact rule",
    ["draft", "pending", "proposed", "submitted"],
  ),
};

export function getActionDefinition(resourceKey) {
  return ACTION_DEFINITIONS[resourceKey] || null;
}

// A record is actionable when its `status` OR `approvalStatus` field is
// in the definition's pending list. Some resources (e.g. matchday
// squads) carry the workflow state on approvalStatus while `status`
// holds the domain state.
export function isPendingStatus(definition, record) {
  if (!definition || !record) return false;
  const candidates = [record.status, record.approvalStatus]
    .filter((value) => value !== undefined && value !== null)
    .map((value) => String(value).toLowerCase());
  return definition.pendingStatuses.some((status) =>
    candidates.includes(String(status).toLowerCase()),
  );
}
