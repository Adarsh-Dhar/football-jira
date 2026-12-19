// Navigation source of truth for SCOUT DESK.
//
// PHASE 1 (interim): the matchday destinations (Matches, Action
// Queue) are gone. The product surface is the Players workspace
// (the existing Recruitment & Scouting pipeline) plus one
// admin-only Configuration destination. Phase 3 replaces this list
// with the six SCOUT DESK destinations: Dashboard, Players,
// Assignments, Reports, Shortlists, Configuration.
//
// Backend modules, permissions and the non-scouting pages are
// untouched - they are hidden from navigation, not deleted.
//
// A section renders one of:
//   - kind "page":    an existing dedicated page component (pageId)
//   - kind "records": curated record lists picked from PAGES (picks)
//   - kind "panel":   a renderer supplied by the shell (settings, ...)
//   - kind "player360": the Player 360 record hub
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
    id: "players",
    title: "Players",
    sections: [
      {
        id: "pipeline",
        title: "Players",
        access: "recruitment",
        kind: "page",
        pageId: "recruitment",
      },
    ],
  },
];

// Configuration is NOT an operational destination. It holds the
// club & Jira setup panel for administrators only; every section is
// role-restricted by `allowedRoles` AND by its existing page gate;
// the backend remains authoritative.
export const ADMIN_AREA = {
  id: "configuration",
  title: "Configuration",
  sections: [
    {
      id: "settings",
      title: "Club & Jira setup",
      kind: "panel",
      panel: "settings",
      allowedRoles: ["admin"],
    },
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

// Default landing area. SCOUT DESK lands every role on Players.
// A convenience only; never a permission.
export function defaultLanding(roles = []) {
  return "players";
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
