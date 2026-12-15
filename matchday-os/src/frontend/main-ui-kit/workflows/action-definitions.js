// Approval / workflow action definitions.
//
// Each entry maps a resource to the dedicated backend endpoints the
// UI may call. `path` uses ":id" which is replaced with the record id.
// `statuses` lists the record statuses for which the action is
// offered; anything else renders read-only. Rejection may include an
// optional reason when the backend accepts one.

export const ACTION_DEFINITIONS = {
  "squad-player-coordination/selections": {
    label: "Squad selection",
    approve: {
      method: "POST",
      path: "/modules/squad-player-coordination/selections/:id/approve",
    },
    reject: {
      method: "POST",
      path: "/modules/squad-player-coordination/selections/:id/reject",
      acceptsReason: true,
    },
    pendingStatuses: ["pending", "pending_approval", "submitted"],
  },
  "injury-management-rehabilitation/clearances": {
    label: "Medical clearance",
    approve: {
      method: "POST",
      path: "/modules/injury-management-rehabilitation/clearances/:id/approve",
    },
    reject: {
      method: "POST",
      path: "/modules/injury-management-rehabilitation/clearances/:id/reject",
      acceptsReason: true,
    },
    pendingStatuses: ["pending", "pending_approval", "submitted", "requested"],
  },
  "fixture-matchweek-manager/matchday-squads": {
    label: "Matchday squad",
    approve: {
      method: "POST",
      path: "/modules/fixture-matchweek-manager/matchday-squads/:id/approve",
    },
    reject: {
      method: "POST",
      path: "/modules/fixture-matchweek-manager/matchday-squads/:id/reject",
      acceptsReason: true,
    },
    pendingStatuses: ["pending", "pending_approval", "submitted"],
  },
  "coaching-training-management/session-plans": {
    label: "Training plan",
    approve: {
      method: "POST",
      path: "/modules/coaching-training-management/session-plans/:id/approve",
    },
    reject: {
      method: "POST",
      path: "/modules/coaching-training-management/session-plans/:id/reject",
      acceptsReason: true,
    },
    pendingStatuses: ["pending", "pending_approval", "draft", "submitted"],
  },
  "tactical-strategy-decision-management/game-plans": {
    label: "Game plan",
    approve: {
      method: "POST",
      path: "/modules/tactical-strategy-decision-management/game-plans/:id/approve",
    },
    reject: {
      method: "POST",
      path: "/modules/tactical-strategy-decision-management/game-plans/:id/reject",
      acceptsReason: true,
    },
    pendingStatuses: ["pending", "pending_approval", "draft", "submitted"],
  },
  "tactical-strategy-decision-management/lineups": {
    label: "Lineup",
    approve: {
      method: "POST",
      path: "/modules/tactical-strategy-decision-management/lineups/:id/approve",
    },
    reject: {
      method: "POST",
      path: "/modules/tactical-strategy-decision-management/lineups/:id/reject",
      acceptsReason: true,
    },
    pendingStatuses: ["pending", "pending_approval", "draft", "submitted"],
  },
  "contracts-transfers-registration/contracts": {
    label: "Contract",
    approve: {
      method: "POST",
      path: "/modules/contracts-transfers-registration/contracts/:id/approve",
    },
    pendingStatuses: ["pending", "pending_approval", "draft", "submitted"],
  },
  "contracts-transfers-registration/transfers": {
    label: "Transfer",
    approve: {
      method: "POST",
      path: "/modules/contracts-transfers-registration/transfers/:id/approve",
    },
    pendingStatuses: ["pending", "pending_approval", "submitted"],
  },
  "finance-budgets-club-expenditure/budgets": {
    label: "Budget",
    approve: {
      method: "POST",
      path: "/modules/finance-budgets-club-expenditure/budgets/:id/approve",
    },
    reject: {
      method: "POST",
      path: "/modules/finance-budgets-club-expenditure/budgets/:id/reject",
      acceptsReason: true,
    },
    pendingStatuses: ["pending", "pending_approval", "draft", "submitted"],
  },
  "finance-budgets-club-expenditure/purchase-requests": {
    label: "Purchase request",
    approve: {
      method: "POST",
      path: "/modules/finance-budgets-club-expenditure/purchase-requests/:id/approve",
    },
    reject: {
      method: "POST",
      path: "/modules/finance-budgets-club-expenditure/purchase-requests/:id/reject",
      acceptsReason: true,
    },
    pendingStatuses: ["pending", "pending_approval", "submitted"],
  },
  "recruitment-scouting-talent-identification/approvals": {
    label: "Recruitment approval",
    approve: {
      method: "POST",
      path: "/modules/recruitment-scouting-talent-identification/approvals/:id/approve",
    },
    reject: {
      method: "POST",
      path: "/modules/recruitment-scouting-talent-identification/approvals/:id/reject",
      acceptsReason: true,
    },
    pendingStatuses: ["pending", "pending_approval", "submitted"],
  },
  "medical-performance-coordination/clearance-requests": {
    label: "Medical clearance request",
    approve: {
      method: "POST",
      path: "/modules/medical-performance-coordination/clearance-requests/:id/approve",
    },
    reject: {
      method: "POST",
      path: "/modules/medical-performance-coordination/clearance-requests/:id/reject",
      acceptsReason: true,
    },
    pendingStatuses: ["pending", "pending_approval", "requested", "submitted"],
  },
  "staff-management-human-resources/leave-requests": {
    label: "Leave request",
    approve: {
      method: "POST",
      path: "/modules/staff-management-human-resources/leave-requests/:id/approve",
    },
    reject: {
      method: "POST",
      path: "/modules/staff-management-human-resources/leave-requests/:id/reject",
      acceptsReason: true,
    },
    pendingStatuses: ["pending", "pending_approval", "submitted"],
  },
};

export function getActionDefinition(resourceKey) {
  return ACTION_DEFINITIONS[resourceKey] || null;
}

export function isPendingStatus(definition, status) {
  if (!definition) return false;
  const value = String(status || "").toLowerCase();
  return definition.pendingStatuses.some((s) => s === value);
}
