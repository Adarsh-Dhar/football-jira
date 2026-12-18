// Universal search: fans out to EXISTING list endpoints and filters the
// responses. Each source is checked against the page-level role gate
// AND the destination view's gate before it is queried, and a
// 403/error on one source only drops that group. The backend remains
// the authority for what a user may read.
//
// Pagination: the backend caps pageSize at 100, so each source walks
// up to MAX_PAGES pages of 100 and keeps the first PER_SOURCE matches,
// instead of only ever searching the first 50 records.

import { apiRequest, extractCollection, toQueryString } from "../../api";
import { canSeePage } from "../../workflows/permissions";
import { getArea, sectionVisible, sectionTargets, viewVisible } from "../../workflows/navigation-catalog";

const PAGE_SIZE = 100;
const MAX_PAGES = 5;
const PER_SOURCE = 8;

// A source is searched only if the role may see its page AND the
// section/view a result would open, so search never links somewhere
// the user cannot reach.
function canOpen(source, roles) {
  const section = getArea(source.go[0])?.sections.find((s) => s.id === source.go[1]);
  if (!section || !sectionVisible(section, roles)) return false;
  if (!source.go[2] || !section.views) return true;
  const view = sectionTargets(section).find((v) => v.id === source.go[2]);
  return Boolean(view && viewVisible(view, roles));
}

export const SEARCH_SOURCES = [
  { id: "players", label: "Players", path: "/modules/squad-player-coordination/players", labelKeys: ["fullName"], subKeys: ["position", "status"], access: "squad", go: ["squad", "squad", "profiles"], ctxKey: "playerId" },
  { id: "fixtures", label: "Fixtures", path: "/modules/fixture-matchweek-manager/fixtures", labelKeys: ["opponent", "competitionName"], subKeys: ["kickoffAt", "venue"], access: "matchweek", go: ["matchday", "match-centre", "fixture-centre"], ctxKey: "fixtureId" },
  { id: "match-reports", label: "Match reports", path: "/modules/fixture-matchweek-manager/match-reports", labelKeys: ["fixtureName", "score", "title"], subKeys: ["status"], access: "matchweek", go: ["matchday", "match-centre", "fixture-centre"], ctxKey: "fixtureId" },
  // Game plans carry fixtureId, so results deep-link into that
  // fixture's Match Centre rather than a standalone tactics view.
  { id: "game-plans", label: "Game plans", path: "/modules/tactical-strategy-decision-management/game-plans", labelKeys: ["title"], subKeys: ["formation", "status"], access: "tactical", go: ["matchday", "match-centre", "fixture-centre"], ctxKey: "fixtureId" },
  { id: "sessions", label: "Training sessions", path: "/modules/coaching-training-management/sessions", labelKeys: ["title"], subKeys: ["sessionDate", "status"], access: "training", go: ["training", "training", "workspace"] },
  { id: "staff", label: "Staff", path: "/modules/staff-management-human-resources/staff", labelKeys: ["fullName"], subKeys: ["jobTitle", "departmentName"], access: "people-academy", go: ["admin", "people"] },
  // Contracts open the player's 360 profile - contract detail is part
  // of the unified player experience, not a sibling view.
  { id: "contracts", label: "Contracts", path: "/modules/contracts-transfers-registration/contracts", labelKeys: ["playerName", "title"], subKeys: ["status", "expiresOn"], access: "contracts", go: ["squad", "squad", "profiles"], ctxKey: "playerId" },
  // Recruitment targets deep-link into the candidate profile inside
  // the single pipeline.
  { id: "targets", label: "Recruitment targets", path: "/modules/recruitment-scouting-talent-identification/targets", labelKeys: ["playerName", "title"], subKeys: ["position", "currentClub"], access: "recruitment", go: ["recruitment", "pipeline"], ctxKey: "targetId" },
  { id: "facilities", label: "Facilities", path: "/modules/facilities-infrastructure-maintenance/facilities", labelKeys: ["name"], subKeys: ["facilityType", "location"], access: "club-operations", go: ["admin", "operations-hub"] },
  { id: "tasks", label: "Tasks", path: "/modules/communication-internal-collaboration/action-items", labelKeys: ["title"], subKeys: ["assigneeName", "status"], access: "administration", go: ["home", "overview"] },
  { id: "documents", label: "Club documents", path: "/modules/club-knowledge-standard-operating-procedures/documents", labelKeys: ["title"], subKeys: ["docType", "status"], access: "administration", go: ["admin", "administration"] },
];

const textOf = (item, keys) => keys.map((key) => item?.[key]).filter(Boolean).join(" ");

export function matches(item, source, term) {
  const haystack = `${textOf(item, source.labelKeys)} ${textOf(item, source.subKeys)}`.toLowerCase();
  return haystack.includes(term.toLowerCase());
}

/**
 * Fetches up to MAX_PAGES pages for one source, collecting matching
 * items until PER_SOURCE hits or the collection is exhausted. The
 * backend's `search` param is sent on every page; client-side
 * filtering remains as a fallback for endpoints that ignore it.
 */
async function searchSource(source, term, request) {
  const hits = [];
  for (let page = 1; page <= MAX_PAGES && hits.length < PER_SOURCE; page += 1) {
    const payload = await request(
      `${source.path}${toQueryString({ search: term, page, pageSize: PAGE_SIZE })}`,
    );
    const { items, meta } = extractCollection(payload);
    for (const item of items) {
      if (matches(item, source, term)) hits.push(item);
      if (hits.length >= PER_SOURCE) break;
    }
    const total = meta?.total;
    const exhausted =
      items.length < PAGE_SIZE ||
      (typeof total === "number" && page * PAGE_SIZE >= total);
    if (exhausted) break;
  }
  return hits.slice(0, PER_SOURCE);
}

export async function searchClub(term, roles = [], { perGroup = 5, request = apiRequest } = {}) {
  const trimmed = String(term || "").trim();
  if (trimmed.length < 2) return [];
  const sources = SEARCH_SOURCES.filter((source) => canSeePage(source.access, roles) && canOpen(source, roles));
  const settled = await Promise.all(
    sources.map(async (source) => {
      try {
        const hits = await searchSource(source, trimmed, request);
        return { source, hits: hits.slice(0, perGroup) };
      } catch {
        return { source, hits: [], unavailable: true };
      }
    }),
  );
  return settled.filter((group) => group.hits.length);
}
