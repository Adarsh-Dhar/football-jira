// Navigation source of truth for MATCHDAY OS.
//
// Six primary destinations (areas) group the existing screens by how a
// football club is run. Each area has child sections. A section renders
// one of:
//   - kind "page":    an existing dedicated page component (pageId)
//   - kind "records": generic record lists picked from PAGES (picks)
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
    id: "overview",
    title: "Overview",
    sections: [
      { id: "command-centre", title: "Command Centre", kind: "panel", panel: "dashboard" },
      { id: "my-actions", title: "My Actions", kind: "actions" },
      { id: "calendar", title: "Calendar", kind: "panel", panel: "calendar" },
      { id: "briefings", title: "Briefings", kind: "panel", panel: "briefings" },
      { id: "reports", title: "Reports & Insights", kind: "panel", panel: "reports" },
      { id: "management", title: "Departments & Dependencies", kind: "page", pageId: "management", access: "management" },
      { id: "intelligence", title: "Intelligence & Season Plan", kind: "page", pageId: "intelligence", access: "intelligence" },
    ],
  },
  {
    id: "first-team",
    title: "First Team",
    sections: [
      {
        id: "squad", title: "Squad", access: "squad",
        views: [
          { id: "squad", label: "Squad management", kind: "page", pageId: "squad" },
          { id: "eligibility", label: "Eligibility & suspensions", kind: "page", pageId: "eligibility" },
        ],
      },
      {
        id: "matchweek", title: "Matchweek", access: "matchweek",
        views: [
          { id: "fixture-centre", label: "Fixture Centre", kind: "fixture-centre" },
          { id: "matchweek", label: "Matchweek", kind: "page", pageId: "matchweek" },
          { id: "eligibility", label: "Eligibility", kind: "page", pageId: "eligibility" },
        ],
      },
      { id: "training", title: "Training", kind: "page", pageId: "training", access: "training" },
      { id: "tactical", title: "Tactics", kind: "page", pageId: "tactical", access: "tactical" },
      { id: "performance", title: "Performance", kind: "page", pageId: "performance", access: "performance" },
    ],
  },
  {
    id: "players",
    title: "Players",
    sections: [
      { id: "profiles", title: "Player Profiles", kind: "player360", access: "squad" },
      { id: "medical", title: "Medical & Rehabilitation", kind: "page", pageId: "medical", access: "medical" },
      { id: "welfare", title: "Welfare & Relations", kind: "page", pageId: "player-relations", access: "player-relations" },
      {
        id: "discipline", title: "Discipline", kind: "records", access: "player-relations",
        description: "Incidents, sanctions, cards, suspensions, appeals and disciplinary notices.",
        picks: [
          m("player-discipline-fines-behaviour-management"),
          "suspension-player-eligibility-management/card-events",
          "suspension-player-eligibility-management/suspensions",
          "suspension-player-eligibility-management/appeals",
          "match-officials-competition-administration/disciplinary-notices",
        ],
      },
      { id: "contracts", title: "Contracts & Registration", kind: "page", pageId: "contracts", access: "contracts" },
    ],
  },
  {
    id: "recruitment",
    title: "Recruitment",
    sections: [
      { id: "overview", title: "Recruitment Overview", kind: "page", pageId: "recruitment", access: "recruitment" },
      { id: "assignments", title: "Scouting Assignments", kind: "records", access: "recruitment", picks: ["recruitment-scouting-talent-identification/scouting-assignments"] },
      { id: "targets", title: "Targets", kind: "records", access: "recruitment", picks: ["recruitment-scouting-talent-identification/targets"] },
      { id: "reports", title: "Scouting Reports", kind: "records", access: "recruitment", picks: ["recruitment-scouting-talent-identification/scouting-reports", "recruitment-scouting-talent-identification/reports"] },
      { id: "shortlists", title: "Shortlists", kind: "records", access: "recruitment", picks: ["recruitment-scouting-talent-identification/shortlists"] },
      { id: "trials", title: "Trials", kind: "records", access: "recruitment", picks: ["recruitment-scouting-talent-identification/trials", "recruitment-scouting-talent-identification/meetings"] },
      { id: "due-diligence", title: "Due Diligence", kind: "records", access: "recruitment", picks: ["recruitment-scouting-talent-identification/due-diligence", "recruitment-scouting-talent-identification/medical-requests"] },
      { id: "approvals", title: "Recruitment Approvals", kind: "records", access: "recruitment", picks: ["recruitment-scouting-talent-identification/approvals"] },
      {
        id: "transfers", title: "Transfer Pipeline", kind: "records", access: "contracts",
        description: "Transfers, registrations and windows (shared with Players › Contracts & Registration).",
        picks: [
          "contracts-transfers-registration/transfers",
          "contracts-transfers-registration/registrations",
          "contracts-transfers-registration/transfer-windows",
        ],
      },
    ],
  },
  {
    id: "club-operations",
    title: "Club Operations",
    sections: [
      { id: "hub", title: "Operations Hub", kind: "page", pageId: "club-operations", access: "club-operations" },
      { id: "matchday", title: "Matchday Operations", kind: "records", access: "club-operations", picks: [m("matchday-operations-incident-centre")] },
      { id: "medical-ops", title: "Medical Operations", kind: "records", access: "medical", picks: [m("medical-performance-coordination")] },
      { id: "travel", title: "Travel", kind: "records", access: "club-operations", picks: [m("travel-logistics-management"), m("travel-accommodation-relocation")] },
      { id: "facilities", title: "Facilities", kind: "records", access: "club-operations", picks: [m("facilities-infrastructure-maintenance")] },
      { id: "kit", title: "Kit & Equipment", kind: "records", access: "club-operations", picks: [m("kit-equipment-management")] },
      { id: "nutrition", title: "Nutrition & Catering", kind: "records", access: "club-operations", picks: [m("nutrition-catering-management")] },
    ],
  },
  {
    id: "club-office",
    title: "Club Office",
    sections: [
      { id: "people", title: "People & HR", kind: "page", pageId: "people-academy", access: "people-academy" },
      { id: "academy", title: "Academy", kind: "records", access: "people-academy", picks: [m("academy-youth-development")] },
      { id: "finance", title: "Finance", kind: "page", pageId: "finance", access: "finance" },
      { id: "governance", title: "Governance & Compliance", kind: "page", pageId: "governance", access: "governance" },
      {
        id: "commercial", title: "Commercial & Media", access: "media",
        views: [
          { id: "media", label: "Media & communications", kind: "page", pageId: "media" },
          { id: "events", label: "Events & hospitality", kind: "records", picks: [m("club-events-hospitality-community-engagement")] },
        ],
      },
      { id: "administration", title: "Administration", kind: "page", pageId: "administration", access: "administration" },
    ],
  },
];

// Settings is not a primary destination; it is reached from the top bar.
export const SETTINGS_AREA = {
  id: "settings",
  title: "Settings",
  sections: [
    { id: "general", title: "Club settings", kind: "panel", panel: "settings" },
    {
      id: "explorer", title: "Advanced Data Explorer", kind: "panel", panel: "explorer",
      allowedRoles: ["admin", "staff"],
    },
  ],
};

const ALL_AREAS = [...AREAS, SETTINGS_AREA];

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
  if (has("admin") || has("staff")) return "overview";
  if (has("coach")) return "first-team";
  if (has("medical")) return "players";
  if (has("finance") || has("media")) return "club-office";
  return "overview";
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
