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
        access: ["squad", "medical", "player-relations", "contracts"],
        views: [
          // SquadPage = squad board + Player 360 (profile, availability,
          // medical, contract, performance, welfare and discipline in
          // one permission-aware profile call). This is the ONLY
          // manager-facing squad view.
          { id: "profiles", label: "Squad & Player 360", kind: "page", pageId: "squad", access: "squad" },
          // Specialist queues remain for the roles that own them and
          // for administrators, but are no longer sibling views for
          // ordinary managers - that detail lives inside Player 360.
          { id: "medical", label: "Medical & injuries", kind: "page", pageId: "medical", access: "medical", allowedRoles: ["admin", "medical"] },
          { id: "contracts", label: "Contracts & registration", kind: "page", pageId: "contracts", access: "contracts", allowedRoles: ["admin", "finance"] },
          { id: "welfare", label: "Welfare & relations", kind: "page", pageId: "player-relations", access: "player-relations", allowedRoles: ["admin"] },
          { id: "eligibility", label: "Eligibility & suspensions", kind: "page", pageId: "eligibility", access: "eligibility", allowedRoles: ["admin"] },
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
          // FixtureCentre is THE Matchday workspace: one fixture,
          // six contextual tabs (overview, team, tactics,
          // preparation, operations, report) plus admin-only records.
          { id: "fixture-centre", label: "Match centre", kind: "fixture-centre" },
          // The standalone pages stay for administrators; managers
          // work the same workflows inside the fixture tabs, so they
          // are not offered as sibling views.
          { id: "matchweek", label: "Matchweek workspace", kind: "page", pageId: "matchweek", allowedRoles: ["admin"] },
          { id: "tactics", label: "Tactics & opposition", kind: "page", pageId: "tactical", access: "tactical", allowedRoles: ["admin"] },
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
          { id: "workspace", label: "Training & performance", kind: "page", pageId: "training" },
          // Kept as a records-focused view so administrators retain
          // the generic performance resource screens.
          { id: "performance-records", label: "Performance records", kind: "page", pageId: "performance", access: "performance", allowedRoles: ["admin"] },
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
        // One pipeline for managers: RecruitmentPage = pipeline board
        // + CandidateProfile (reports, trials, due diligence, medicals,
        // approvals and signed-player linking). The generic scouting
        // records stay on the page's admin-only records tab, and
        // transfers live under Squad › Contracts for admins/finance.
        kind: "page",
        pageId: "recruitment",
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

// A view is visible when the section is visible AND both its own
// `allowedRoles` list (if any) and `access` page gate (if any) pass.
// `allowedRoles` is how specialist queues stay available to admins
// and their owning role without becoming manager-facing views.
export function viewVisible(view, roles = []) {
  if (view.allowedRoles && !view.allowedRoles.some((role) => roles.includes(role))) return false;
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
