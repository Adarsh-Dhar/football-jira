// Navigation source of truth for MATCHDAY OS.
//
// Five manager destinations (Home, Squad, Matchday, Training, Recruitment)
// group the existing screens by how a football manager works. Back-office
// pages live in the separate Admin area. Each area has child sections. A section renders
// one of:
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

const m = (id) => `${id}/*`;

export const AREAS = [
  {
    id: "home",
    title: "Home",
    sections: [
      { id: "command-centre", title: "Command Centre", kind: "panel", panel: "dashboard" },
      { id: "my-actions", title: "My Actions", kind: "actions" },
      { id: "calendar", title: "Calendar", kind: "panel", panel: "calendar" },
      { id: "briefings", title: "Briefings", kind: "panel", panel: "briefings" },
      { id: "reports", title: "Reports & Insights", kind: "panel", panel: "reports" },
    ],
  },
  {
    id: "squad",
    title: "Squad",
    sections: [
      // SquadPage = squad board + Player 360 (profile, availability, medical,
      // contract, performance, welfare and discipline in one call).
      { id: "squad", title: "Squad & Player Profiles", kind: "page", pageId: "squad", access: "squad" },
      { id: "medical", title: "Medical & Injuries", kind: "page", pageId: "medical", access: "medical" },
      {
        id: "availability", title: "Availability & Eligibility", access: "squad",
        views: [
          {
            id: "availability", label: "Availability & selections", kind: "records",
            description: "Availability, squad memberships and selections.",
            picks: [
              "squad-player-coordination/availability",
              "squad-player-coordination/memberships",
              "squad-player-coordination/selections",
            ],
          },
          { id: "eligibility", label: "Eligibility & suspensions", kind: "page", pageId: "eligibility", access: "eligibility" },
        ],
      },
      {
        id: "development", title: "Development & Performance", access: "squad",
        views: [
          {
            id: "development", label: "Development objectives", kind: "records",
            description: "Development objectives, performance objectives and review meetings.",
            picks: [
              "coaching-training-management/development-objectives",
              "player-performance-sports-science/objectives",
              "player-performance-sports-science/review-meetings",
            ],
          },
          { id: "performance", label: "Fitness, GPS & workload", kind: "page", pageId: "performance", access: "performance" },
        ],
      },
      { id: "contracts", title: "Contracts & Registration", kind: "page", pageId: "contracts", access: "contracts" },
      {
        id: "discipline", title: "Welfare & Discipline", access: "player-relations",
        views: [
          { id: "welfare", label: "Welfare & relations", kind: "page", pageId: "player-relations" },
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
        ],
      },
      { id: "academy", title: "Academy", kind: "records", access: "people-academy", description: "Youth teams, coaches, guardians and development.", picks: ["academy-youth-development/*"] },
    ],
  },
  {
    id: "matchday",
    title: "Matchday",
    sections: [
      {
        id: "match-centre", title: "Match Centre", access: "matchweek",
        views: [
          { id: "fixture-centre", label: "Fixture Centre", kind: "fixture-centre" },
          { id: "matchweek", label: "Matchweek & selection", kind: "page", pageId: "matchweek" },
          { id: "eligibility", label: "Eligibility", kind: "page", pageId: "eligibility", access: "eligibility" },
        ],
      },
      { id: "tactics", title: "Tactics & Opposition", kind: "page", pageId: "tactical", access: "tactical" },
      {
        id: "operations", title: "Matchday Operations", access: "club-operations",
        views: [
          { id: "matchday-ops", label: "Matchday plans & incidents", kind: "records", picks: ["matchday-operations-incident-centre/*"] },
          { id: "travel", label: "Travel & logistics", kind: "records", picks: ["travel-logistics-management/*", "travel-accommodation-relocation/*"] },
          { id: "kit-catering", label: "Kit & catering", kind: "records", picks: ["kit-equipment-management/*", "nutrition-catering-management/*"] },
        ],
      },
      {
        id: "reports", title: "Match Reports", kind: "records", access: "matchweek",
        description: "Match reports and per-player match summaries.",
        picks: ["fixture-matchweek-manager/match-reports", "player-performance-sports-science/match-summaries"],
      },
    ],
  },
  {
    id: "training",
    title: "Training",
    sections: [
      { id: "training", title: "Planner, Sessions & Attendance", kind: "page", pageId: "training", access: "training" },
      { id: "performance", title: "Fitness, GPS & Workload", kind: "page", pageId: "performance", access: "performance" },
    ],
  },
  {
    id: "recruitment",
    title: "Recruitment",
    sections: [
      { id: "pipeline", title: "Pipeline", kind: "page", pageId: "recruitment", access: "recruitment" },
      { id: "scouting", title: "Scouting", kind: "records", access: "recruitment", picks: ["recruitment-scouting-talent-identification/scouting-assignments", "recruitment-scouting-talent-identification/scouting-reports", "recruitment-scouting-talent-identification/reports"] },
      { id: "targets", title: "Targets & Shortlists", kind: "records", access: "recruitment", picks: ["recruitment-scouting-talent-identification/targets", "recruitment-scouting-talent-identification/shortlists"] },
      { id: "trials", title: "Trials & Due Diligence", kind: "records", access: "recruitment", picks: ["recruitment-scouting-talent-identification/trials", "recruitment-scouting-talent-identification/meetings", "recruitment-scouting-talent-identification/due-diligence", "recruitment-scouting-talent-identification/medical-requests"] },
      { id: "approvals", title: "Approvals", kind: "records", access: "recruitment", picks: ["recruitment-scouting-talent-identification/approvals"] },
      {
        id: "transfers", title: "Transfers", kind: "records", access: "contracts",
        description: "Transfers, registrations and windows (shared with Squad › Contracts & Registration).",
        picks: ["contracts-transfers-registration/transfers", "contracts-transfers-registration/registrations", "contracts-transfers-registration/transfer-windows"],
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
  if (section.access && !canSeePage(section.access, roles)) return false;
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
