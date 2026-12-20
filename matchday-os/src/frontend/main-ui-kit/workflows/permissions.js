// Permission metadata for the dedicated MATCHDAY CONTROL screens.
//
// The backend remains the authority: every route enforces its own
// requirePermission(...) check and RLS scopes rows to the active
// club. This file only decides what the UI *offers* to render, so a
// user without a permission sees an explanation instead of a button
// that is guaranteed to fail with 403.
//
// Roles come from /forge/bootstrap (activeClub.roles). Permission
// strings mirror the backend Permission enum names; unknown or
// missing roles simply hide the action.

// Canonical action vocabulary, mirroring modules/shared/permissions
// (PERMISSION_ACTIONS) and the backend requirePermission middleware.
// The backend enforces every one of these; the UI only decides
// whether to render the control.
export const PERMISSION_ACTIONS = Object.freeze([
  "view",
  "create",
  "update",
  "approve",
  "reject",
  "publish",
  "export",
  "archive",
  "confidential",
]);

// Actions that touch restricted domains (clinical records,
// safeguarding cases, welfare, finance, employment). Backend
// routes require an explicit confidential grant; the UI should
// never render these surfaces to roles lacking the page gate.
export const CONFIDENTIAL_ACTIONS = Object.freeze([
  "confidential",
]);

export const CLUB_ROLES = {
  ADMIN: "admin",
  STAFF: "staff",
  COACH: "coach",
  MEDICAL: "medical",
  FINANCE: "finance",
  MEDIA: "media",
  VIEWER: "viewer",
  HEAD_SCOUT: "head_scout",
  SCOUT: "scout",
  RECRUITMENT_DIRECTOR: "recruitment_director",
};

/**
 * Maps a page id to the roles allowed to see it at all. Pages not
 * listed here are visible to any provisioned club member; sensitive
 * pages (medical detail, welfare, finance) stay restricted.
 */
export const PAGE_PERMISSIONS = {
  management: [CLUB_ROLES.ADMIN, CLUB_ROLES.STAFF],
  squad: [CLUB_ROLES.ADMIN, CLUB_ROLES.STAFF, CLUB_ROLES.COACH],
  matchweek: [CLUB_ROLES.ADMIN, CLUB_ROLES.STAFF, CLUB_ROLES.COACH],
  medical: [CLUB_ROLES.ADMIN, CLUB_ROLES.STAFF, CLUB_ROLES.MEDICAL],
  training: [CLUB_ROLES.ADMIN, CLUB_ROLES.STAFF, CLUB_ROLES.COACH],
  tactical: [CLUB_ROLES.ADMIN, CLUB_ROLES.STAFF, CLUB_ROLES.COACH],
  eligibility: [CLUB_ROLES.ADMIN, CLUB_ROLES.STAFF, CLUB_ROLES.COACH],
  performance: [CLUB_ROLES.ADMIN, CLUB_ROLES.STAFF, CLUB_ROLES.COACH],
  "player-relations": [CLUB_ROLES.ADMIN, CLUB_ROLES.STAFF],
  contracts: [CLUB_ROLES.ADMIN, CLUB_ROLES.STAFF, CLUB_ROLES.FINANCE],
  recruitment: [
    CLUB_ROLES.ADMIN,
    CLUB_ROLES.STAFF,
    CLUB_ROLES.HEAD_SCOUT,
    CLUB_ROLES.SCOUT,
    CLUB_ROLES.RECRUITMENT_DIRECTOR,
  ],
  // SCOUT DESK destinations. Staff stays listed so existing demo
  // users keep access; the backend remains authoritative.
  "scout-dashboard": [
    CLUB_ROLES.ADMIN,
    CLUB_ROLES.STAFF,
    CLUB_ROLES.HEAD_SCOUT,
    CLUB_ROLES.SCOUT,
    CLUB_ROLES.RECRUITMENT_DIRECTOR,
  ],
  assignments: [
    CLUB_ROLES.ADMIN,
    CLUB_ROLES.STAFF,
    CLUB_ROLES.HEAD_SCOUT,
    CLUB_ROLES.SCOUT,
  ],
  reports: [
    CLUB_ROLES.ADMIN,
    CLUB_ROLES.STAFF,
    CLUB_ROLES.HEAD_SCOUT,
    CLUB_ROLES.SCOUT,
  ],
  shortlists: [
    CLUB_ROLES.ADMIN,
    CLUB_ROLES.STAFF,
    CLUB_ROLES.HEAD_SCOUT,
    CLUB_ROLES.RECRUITMENT_DIRECTOR,
  ],
  videos: [
    CLUB_ROLES.ADMIN,
    CLUB_ROLES.STAFF,
    CLUB_ROLES.HEAD_SCOUT,
    CLUB_ROLES.SCOUT,
    CLUB_ROLES.RECRUITMENT_DIRECTOR,
  ],
  "club-operations": [CLUB_ROLES.ADMIN, CLUB_ROLES.STAFF],
  "people-academy": [CLUB_ROLES.ADMIN, CLUB_ROLES.STAFF],
  finance: [CLUB_ROLES.ADMIN, CLUB_ROLES.STAFF, CLUB_ROLES.FINANCE],
  governance: [CLUB_ROLES.ADMIN],
  media: [CLUB_ROLES.ADMIN, CLUB_ROLES.STAFF, CLUB_ROLES.MEDIA],
  intelligence: [CLUB_ROLES.ADMIN, CLUB_ROLES.STAFF],
  administration: [CLUB_ROLES.ADMIN],
};

/**
 * Resource-level action gates. `create`/`approve` list the roles
 * that should see the corresponding buttons; the backend still
 * enforces the real permission on every request.
 */
export const ACTION_PERMISSIONS = {
  "squad-player-coordination/players": {
    read: [
      CLUB_ROLES.ADMIN,
      CLUB_ROLES.STAFF,
      CLUB_ROLES.COACH,
      CLUB_ROLES.MEDICAL,
      CLUB_ROLES.FINANCE,
      CLUB_ROLES.VIEWER,
    ],
    create: [CLUB_ROLES.ADMIN, CLUB_ROLES.STAFF, CLUB_ROLES.COACH],
  },
  "squad-player-coordination/selections": {
    approve: [CLUB_ROLES.ADMIN, CLUB_ROLES.STAFF, CLUB_ROLES.COACH],
  },
  "injury-management-rehabilitation/injuries": {
    create: [CLUB_ROLES.ADMIN, CLUB_ROLES.STAFF, CLUB_ROLES.MEDICAL],
  },
  "injury-management-rehabilitation/clearances": {
    approve: [CLUB_ROLES.ADMIN, CLUB_ROLES.STAFF, CLUB_ROLES.MEDICAL],
  },
  "fixture-matchweek-manager/matchday-squads": {
    approve: [CLUB_ROLES.ADMIN, CLUB_ROLES.STAFF, CLUB_ROLES.COACH],
  },
  "coaching-training-management/session-plans": {
    approve: [CLUB_ROLES.ADMIN, CLUB_ROLES.STAFF, CLUB_ROLES.COACH],
  },
  "tactical-strategy-decision-management/game-plans": {
    approve: [CLUB_ROLES.ADMIN, CLUB_ROLES.STAFF, CLUB_ROLES.COACH],
  },
  "tactical-strategy-decision-management/lineups": {
    approve: [CLUB_ROLES.ADMIN, CLUB_ROLES.STAFF, CLUB_ROLES.COACH],
  },
  "contracts-transfers-registration/contracts": {
    create: [CLUB_ROLES.ADMIN, CLUB_ROLES.STAFF],
    approve: [CLUB_ROLES.ADMIN, CLUB_ROLES.STAFF, CLUB_ROLES.FINANCE],
  },
  "contracts-transfers-registration/transfers": {
    approve: [CLUB_ROLES.ADMIN, CLUB_ROLES.STAFF, CLUB_ROLES.FINANCE],
  },
  "finance-budgets-club-expenditure/budgets": {
    create: [CLUB_ROLES.ADMIN, CLUB_ROLES.FINANCE],
    approve: [CLUB_ROLES.ADMIN, CLUB_ROLES.FINANCE],
  },
  "finance-budgets-club-expenditure/purchase-requests": {
    create: [CLUB_ROLES.ADMIN, CLUB_ROLES.STAFF, CLUB_ROLES.FINANCE],
    approve: [CLUB_ROLES.ADMIN, CLUB_ROLES.FINANCE],
  },
  // Player profile edits and pipeline stage moves (PATCH targets).
  // Head Scout manages targets; staff keeps access for existing
  // demo users. The backend requires TargetsManage regardless.
  "recruitment-scouting-talent-identification/targets": {
    create: [CLUB_ROLES.ADMIN, CLUB_ROLES.STAFF, CLUB_ROLES.HEAD_SCOUT],
    update: [CLUB_ROLES.ADMIN, CLUB_ROLES.STAFF, CLUB_ROLES.HEAD_SCOUT],
  },
  // Recruitment approvals: the head scout and admin raise approval
  // requests (ApprovalsManage), the recruitment director and admin
  // record the decision (ApprovalsApprove). Scouts hold no approvals
  // grant at all, so the panel stays hidden for them.
  "recruitment-scouting-talent-identification/approvals": {
    read: [CLUB_ROLES.ADMIN, CLUB_ROLES.HEAD_SCOUT, CLUB_ROLES.RECRUITMENT_DIRECTOR],
    manage: [CLUB_ROLES.ADMIN, CLUB_ROLES.HEAD_SCOUT],
    approve: [CLUB_ROLES.ADMIN, CLUB_ROLES.RECRUITMENT_DIRECTOR],
  },
  // Adding a player to a shortlist is a ShortlistsManage write.
  // The recruitment director only holds shortlists.read, so they
  // review comparisons but cannot change membership. Staff hold
  // recruit.* which includes shortlists.manage.
  "recruitment-scouting-talent-identification/shortlists": {
    manage: [CLUB_ROLES.ADMIN, CLUB_ROLES.STAFF, CLUB_ROLES.HEAD_SCOUT],
  },
  // Scouting assignments list: scouts and field staff read their
  // own work; the recruitment director holds no assignments grant.
  "recruitment-scouting-talent-identification/scouting-assignments": {
    read: [CLUB_ROLES.ADMIN, CLUB_ROLES.STAFF, CLUB_ROLES.HEAD_SCOUT, CLUB_ROLES.SCOUT],
    manage: [CLUB_ROLES.ADMIN, CLUB_ROLES.STAFF, CLUB_ROLES.HEAD_SCOUT],
  },
  // Scouting video library: head scouts manage assets and clips;
  // scouts read the library and record their own observations.
  "recruitment-scouting-talent-identification/videos": {
    manage: [CLUB_ROLES.ADMIN, CLUB_ROLES.STAFF, CLUB_ROLES.HEAD_SCOUT],
  },
  // Report submission is the normal assignment-completion path.
  // submit/manage holders are the roles that can author or review
  // evaluations; approvers (recruitment director) are read-only.
  "recruitment-scouting-talent-identification/scouting-reports": {
    submit: [CLUB_ROLES.ADMIN, CLUB_ROLES.STAFF, CLUB_ROLES.HEAD_SCOUT, CLUB_ROLES.SCOUT],
  },
  // Trials sit under recruit.trials.* - staff's recruit.* wildcard
  // covers it, head scouts and scouts do not hold it.
  "recruitment-scouting-talent-identification/trials": {
    read: [CLUB_ROLES.ADMIN, CLUB_ROLES.STAFF],
    manage: [CLUB_ROLES.ADMIN, CLUB_ROLES.STAFF],
  },
  // Due diligence and medical requests are restricted classes:
  // administrator-only reads and writes.
  "recruitment-scouting-talent-identification/due-diligence": {
    read: [CLUB_ROLES.ADMIN],
    manage: [CLUB_ROLES.ADMIN],
  },
  "recruitment-scouting-talent-identification/medical-requests": {
    read: [CLUB_ROLES.ADMIN],
    manage: [CLUB_ROLES.ADMIN],
  },
  "medical-performance-coordination/clearance-requests": {
    approve: [CLUB_ROLES.ADMIN, CLUB_ROLES.STAFF, CLUB_ROLES.MEDICAL],
  },
  "staff-management-human-resources/leave-requests": {
    approve: [CLUB_ROLES.ADMIN, CLUB_ROLES.STAFF],
  },
  // Fixture-change action plans: only roles whose backend bundle
  // includes impact.action-plans.manage (admin, staff) may approve
  // or reject. Coaches hold read-only impact permissions.
  "change-impact-engine/action-plans": {
    approve: [CLUB_ROLES.ADMIN, CLUB_ROLES.STAFF],
    reject: [CLUB_ROLES.ADMIN, CLUB_ROLES.STAFF],
  },
  // Fixture controls inside Matches: proposing/confirming kickoff
  // changes and postponing fixtures are match-operations writes.
  // Coaches and viewers keep read-only fixture access.
  "fixture-matchweek-manager/kickoff-changes": {
    create: [CLUB_ROLES.ADMIN, CLUB_ROLES.STAFF],
    approve: [CLUB_ROLES.ADMIN, CLUB_ROLES.STAFF],
  },
  "fixture-matchweek-manager/fixtures": {
    update: [CLUB_ROLES.ADMIN, CLUB_ROLES.STAFF],
  },
};

export function rolesForPage(pageId) {
  return PAGE_PERMISSIONS[pageId] || null;
}

export function canSeePage(pageId, roles = []) {
  const allowed = rolesForPage(pageId);
  if (!allowed) return true;
  return allowed.some((role) => roles.includes(role));
}

export function canPerform(resourceKey, action, roles = []) {
  const gate = ACTION_PERMISSIONS[resourceKey]?.[action];
  // No gate defined: let the backend decide (button renders, 403 is
  // shown as a permission message rather than hidden silently).
  if (!gate) return true;
  return gate.some((role) => roles.includes(role));
}

// Generic "All records" browsing is an administrator tool. Manager-facing
// pages hide it; the same lists stay available in Admin and the Advanced
// Data Explorer. Add roles here (e.g. "staff") to re-enable per role.
export const RECORDS_TAB_ROLES = [CLUB_ROLES.ADMIN];

export function canSeeRecordsTab(roles = []) {
  return RECORDS_TAB_ROLES.some((role) => roles.includes(role));
}
