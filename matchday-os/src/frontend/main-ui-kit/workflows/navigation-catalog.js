// Navigation source of truth for SCOUT DESK.
//
// PHASE 3: the SCOUT DESK destinations are
//   Dashboard · Players · Assignments · Reports · Shortlists · Videos · Configuration
// Five operational destinations live in AREAS; Configuration is the
// role-restricted ADMIN_AREA and is appended to the top bar by the shell.
//
// Every destination reuses the existing Recruitment & Scouting
// backend module through the existing record components - no new
// data system. Backend modules, permissions and the non-scouting
// pages are untouched: they are hidden from navigation, not deleted.
//
// A section renders one of:
//   - kind "page":    an existing dedicated page component (pageId)
//   - kind "records": curated record lists picked from PAGES (picks)
//   - kind "panel":   a renderer supplied by the shell (settings, ...)
//   - kind "player360": the Player 360 record hub
//   - `views`:        a small switcher between several of the above
//
// Nothing here changes permissions: `access` names the existing page
// id whose PAGE_PERMISSIONS gate decides visibility. The backend stays
// authoritative for every request.

import { canSeePage } from "./permissions";
import { PAGES } from "./workflow-catalog";
import { WORKSPACE_MODULES } from "../feature-catalog";

export const AREAS = [
  {
    id: "dashboard",
    title: "Dashboard",
    description: "Scouting department overview",
    sections: [
      { id: "overview", title: "Dashboard", access: "scout-dashboard", kind: "page", pageId: "scout-dashboard" },
    ],
  },
  {
    id: "players",
    title: "Players",
    description: "Player database and recruitment pipeline",
    sections: [
      { id: "pipeline", title: "Players", access: "recruitment", kind: "page", pageId: "recruitment" },
    ],
  },
  {
    id: "assignments",
    title: "Assignments",
    description: "Scout allocation and observation tasks",
    sections: [
      { id: "list", title: "Assignments", access: "assignments", kind: "page", pageId: "assignments" },
    ],
  },
  {
    id: "reports",
    title: "Reports",
    description: "Player evaluations and scouting reports",
    sections: [
      { id: "list", title: "Reports", access: "reports", kind: "page", pageId: "reports" },
    ],
  },
  {
    id: "shortlists",
    title: "Shortlists",
    description: "Recruitment targets and comparisons",
    sections: [
      { id: "list", title: "Shortlists", access: "shortlists", kind: "page", pageId: "shortlists" },
    ],
  },
  {
    id: "videos",
    title: "Videos",
    description: "Scouting video library and observations",
    sections: [
      { id: "library", title: "Video library", access: "videos", kind: "page", pageId: "videos" },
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
    {
      // Evaluation template management is a head-scout/admin
      // responsibility; scouts only consume the active templates.
      id: "evaluation-templates",
      title: "Evaluation templates",
      kind: "panel",
      panel: "evaluationTemplates",
      allowedRoles: ["admin", "head_scout"],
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

// Default landing area. SCOUT DESK lands every role on the
// Dashboard. A convenience only; never a permission.
export function defaultLanding(roles = []) {
  return "dashboard";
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
