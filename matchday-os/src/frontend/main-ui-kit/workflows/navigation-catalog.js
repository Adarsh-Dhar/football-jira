// Navigation source of truth for MATCHDAY OS.
//
// Five manager destinations (Home, Squad, Matchday, Training, Recruitment)
// group the existing screens by how a football manager works. Back-office
// pages live in the separate Admin area. Each area has exactly ONE sidebar
// section; everything else is reached through contextual `views` inside
// that section, profile drill-downs or expandable panels - never through
// additional sidebar entries.
//
// A section renders one of:
//   - kind "page":    an existing dedicated page component (pageId)
//   - kind "records": curated record lists picked from PAGES (picks)
//   - kind "panel":   a renderer supplied by the shell (dashboard, ...)
//   - kind "actions" / "player360" / "fixture-centre": record hubs
//   - `views`:        a small switcher between several of the above
//
// Nothing here changes permissions: `access` names the existing page id
// whose PAGE_PERMISSIONS gate decides visibility. The backend stays
// authoritative for every request.

import { canSeePage } from "./permissions";
import { PAGES } from "./workflow-catalog";
import { WORKSPACE_MODULES } from "../feature-catalog";

export const AREAS = [
  {
    id: "home",
    title: "Home",
    sections: [
      // The shell's "home" renderer stacks the command centre, My
      // Actions, calendar, briefings and reports into one overview.
      { id: "overview", title: "Overview", kind: "panel", panel: "home" },
    ],
  },
  {
    id: "squad",
    title: "Squad",
    sections: [
      {
        id: "squad",
        title: "Squad",
        // The section is visible when the role may see ANY of its
        // views; each view still applies its own narrower gate, so a
        // medical user sees Squad › Medical and nothing else.
        access: ["squad", "medical", "eligibility", "player-relations", "contracts", "people-academy"],
        views: [
          // SquadPage = squad board + Player 360 (profile, availability,
          // medical, contract, performance, welfare and discipline in
          // one permission-aware profile call).
          { id: "profiles", label: "Squad & Player 360", kind: "page", pageId: "squad", access: "squad" },
          { id: "medical", label: "Medical & injuries", kind: "page", pageId: "medical", access: "medical" },
          {
            id: "availability", label: "Availability", kind: "records", access: "squad",
            description: "Availability, squad memberships and selections.",
            picks: [
              "squad-player-coordination/availability",
              "squad-player-coordination/memberships",
              "squad-player-coordination/selections",
            ],
          },
          { id: "eligibility", label: "Eligibility & suspensions", kind: "page", pageId: "eligibility", access: "eligibility" },
          {
            id: "development", label: "Development", kind: "records", access: "squad",
            description: "Development objectives, performance objectives and review meetings.",
            picks: [
              "coaching-training-management/development-objectives",
              "player-performance-sports-science/objectives",
              "player-performance-sports-science/review-meetings",
            ],
          },
          { id: "contracts", label: "Contracts & registration", kind: "page", pageId: "contracts", access: "contracts" },
          { id: "welfare", label: "Welfare & relations", kind: "page", pageId: "player-relations", access: "player-relations" },
          {
            id: "discipline", label: "Discipline", kind: "records",
            description: "Incidents, sanctions, cards, suspensions, appeals and disciplinary notices.",
            picks: [
              "player-discipline-fines-behaviour-management/*",
              "suspension-player-eligibility-management/card-events",
              "suspension-player-eligibility-management/suspensions",
              "suspension-player-eligibility-management/appeals",
              "match-officials-competition-administration/disciplinary-notices",
            ],
          },
          { id: "academy", label: "Academy", kind: "records", access: "people-academy", description: "Youth teams, coaches, guardians and development.", picks: ["academy-youth-development/*"] },
        ],
      },
    ],
  },
  {
    id: "matchday",
    title: "Matchday",
    sections: [
      {
        id: "match-centre",
        title: "Match Centre",
        access: "matchweek",
        views: [
          // FixtureCentre is the integrated fixture workspace: one
          // fixture, six contextual tabs (overview, team, tactics,
          // preparation, operations, report) plus the underlying
          // module records.
          { id: "fixture-centre", label: "Fixture workspace", kind: "fixture-centre" },
          { id: "matchweek", label: "Matchweek workspace", kind: "page", pageId: "matchweek" },
          { id: "tactics", label: "Tactics & opposition", kind: "page", pageId: "tactical", access: "tactical" },
          { id: "records", label: "Matchday records", kind: "records", description: "Fixtures, matchweeks, tasks, squads, reports, tactics, travel, kit and catering records.", picks: [
            "fixture-matchweek-manager/*",
            "tactical-strategy-decision-management/*",
            "matchday-operations-incident-centre/*",
            "travel-logistics-management/*",
            "travel-accommodation-relocation/*",
            "kit-equipment-management/*",
            "nutrition-catering-management/*",
          ] },
          { id: "eligibility", label: "Eligibility", kind: "page", pageId: "eligibility", access: "eligibility" },
        ],
      },
    ],
  },
  {
    id: "training",
    title: "Training",
    sections: [
      {
        id: "training",
        title: "Training & performance",
        access: "training",
        views: [
          // TrainingPage hosts the unified workspace: planner,
          // sessions, drills, attendance AND fitness/GPS/workload.
          { id: "workspace", label: "Planner, sessions & performance", kind: "page", pageId: "training" },
          // Kept as a records-focused view so administrators retain
          // the generic performance resource screens.
          { id: "performance-records", label: "Performance records", kind: "page", pageId: "performance", access: "performance" },
        ],
      },
    ],
  },
  {
    id: "recruitment",
    title: "Recruitment",
    sections: [
      {
        id: "pipeline",
        title: "Recruitment pipeline",
        access: "recruitment",
        views: [
          // RecruitmentPage = pipeline board + CandidateProfile
          // (reports, trials, due diligence, medicals, approvals and
          // signed-player linking) in one contextual workflow.
          { id: "pipeline", label: "Pipeline & candidates", kind: "page", pageId: "recruitment" },
          { id: "scouting", label: "Scouting", kind: "records", picks: ["recruitment-scouting-talent-identification/scouting-assignments", "recruitment-scouting-talent-identification/scouting-reports", "recruitment-scouting-talent-identification/reports"] },
          { id: "targets", label: "Targets & shortlists", kind: "records", picks: ["recruitment-scouting-talent-identification/targets", "recruitment-scouting-talent-identification/shortlists"] },
          { id: "trials", label: "Trials & due diligence", kind: "records", picks: ["recruitment-scouting-talent-identification/trials", "recruitment-scouting-talent-identification/meetings", "recruitment-scouting-talent-identification/due-diligence", "recruitment-scouting-talent-identification/medical-requests"] },
          { id: "approvals", label: "Approvals", kind: "records", picks: ["recruitment-scouting-talent-identification/approvals"] },
          {
            id: "transfers", label: "Transfers", kind: "records", access: "contracts",
            description: "Transfers, registrations and windows (shared with Squad › Contracts & registration).",
            picks: ["contracts-transfers-registration/transfers", "contracts-transfers-registration/registrations", "contracts-transfers-registration/transfer-windows"],
          },
        ],
      },
    ],
  },
];

// Admin is NOT a manager destination. It holds the back-office pages that were
// removed from everyday navigation, plus Settings and the Advanced Data
// Explorer. Every section is role-restricted by `allowedRoles` AND by its
// existing page gate; the backend remains authoritative.
export const ADMIN_AREA = {
  id: "admin",
  title: "Admin",
  sections: [
    { id: "general", title: "Club settings", kind: "panel", panel: "settings", allowedRoles: ["admin"] },
    { id: "explorer", title: "Advanced Data Explorer", kind: "panel", panel: "explorer", allowedRoles: ["admin"] },
    { id: "management", title: "Departments & Dependencies", kind: "page", pageId: "management", access: "management", allowedRoles: ["admin"] },
    { id: "intelligence", title: "Intelligence & Automation", kind: "page", pageId: "intelligence", access: "intelligence", allowedRoles: ["admin"] },
    { id: "operations-hub", title: "Club Operations", kind: "page", pageId: "club-operations", access: "club-operations", allowedRoles: ["admin"] },
    { id: "people", title: "People & Academy", kind: "page", pageId: "people-academy", access: "people-academy", allowedRoles: ["admin"] },
    { id: "finance", title: "Finance", kind: "page", pageId: "finance", access: "finance", allowedRoles: ["admin", "finance"] },
    { id: "governance", title: "Governance", kind: "page", pageId: "governance", access: "governance", allowedRoles: ["admin"] },
    { id: "media", title: "Media & Events", access: "media", allowedRoles: ["admin", "media"],
      views: [
        { id: "media", label: "Media & communications", kind: "page", pageId: "media" },
        { id: "events", label: "Events & hospitality", kind: "records", picks: ["club-events-hospitality-community-engagement/*"] },
      ] },
    { id: "administration", title: "Administration", kind: "page", pageId: "administration", access: "administration", allowedRoles: ["admin"] },
  ],
};

const ALL_AREAS = [...AREAS, ADMIN_AREA];

export function getArea(areaId) {
  return ALL_AREAS.find((area) => area.id === areaId) || null;
}

export function sectionVisible(section, roles = []) {
  if (section.allowedRoles && !section.allowedRoles.some((role) => roles.includes(role))) return false;
  // `access` may be a single page gate or a list (visible when ANY
  // gate passes); individual views keep their own narrower checks.
  if (section.access) {
    const gates = Array.isArray(section.access) ? section.access : [section.access];
    if (!gates.some((gate) => canSeePage(gate, roles))) return false;
  }
  return true;
}

// A view is visible when the section is visible AND the view's own
// access gate (if any) passes for the role.
export function viewVisible(view, roles = []) {
  if (view.access && !canSeePage(view.access, roles)) return false;
  return true;
}

export function visibleSections(area, roles = []) {
  return (area?.sections || []).filter((section) => sectionVisible(section, roles));
}

export function visibleAreas(roles = []) {
  return AREAS.filter((area) => visibleSections(area, roles).length > 0);
}

// Default landing area by role. A convenience only; never a permission.
export function defaultLanding(roles = []) {
  const has = (role) => roles.includes(role);
  if (has("admin") || has("staff")) return "home";
  if (has("coach")) return "matchday";
  if (has("medical")) return "squad";
  if (has("finance") || has("media")) return "admin";
  return "home";
}

/**
 * Resolves `picks` ("moduleId/resourceId" or "moduleId/*") into the
 * section definitions used by ResourceSection. Existing PAGES entries
 * win (they carry columns + create forms). Resources that only exist in
 * the generated feature catalogue fall back to a column-less section.
 */
export function resolvePicks(picks = []) {
  const all = PAGES.flatMap((page) => page.sections);
  const out = [];
  const seen = new Set();
  const push = (section) => {
    const key = `${section.moduleId}/${section.resourceId}`;
    if (seen.has(key)) return;
    seen.add(key);
    out.push(section);
  };
  for (const pick of picks) {
    const [moduleId, resourceId] = pick.split("/");
    if (resourceId === "*") {
      const fromPages = all.filter((section) => section.moduleId === moduleId);
      if (fromPages.length) {
        fromPages.forEach(push);
      } else {
        const mod = WORKSPACE_MODULES.find((item) => item.id === moduleId);
        (mod?.resources || []).forEach((resource) => push({ moduleId, resourceId: resource.id, columns: [] }));
      }
    } else {
      const found = all.find((section) => section.moduleId === moduleId && section.resourceId === resourceId);
      if (found) push(found);
      else {
        const mod = WORKSPACE_MODULES.find((item) => item.id === moduleId);
        if (mod?.resources?.some((resource) => resource.id === resourceId)) push({ moduleId, resourceId, columns: [] });
      }
    }
  }
  return out;
}

// Every target a section can render (its own, or each view's).
export function sectionTargets(section) {
  return section.views ? section.views : [section];
}
