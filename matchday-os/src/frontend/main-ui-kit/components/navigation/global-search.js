// Universal search: fans out to EXISTING list endpoints and filters the
// responses. Each source is checked against the page-level role gate
// before it is queried, and a 403/error on one source only drops that
// group. The backend remains the authority for what a user may read.

import { apiRequest, extractCollection, toQueryString } from "../../api";
import { canSeePage } from "../../workflows/permissions";
import { getArea, sectionVisible } from "../../workflows/navigation-catalog";

// A source is searched only if the role may see its page AND the section a
// result would open, so search never links to a section the user cannot reach.
function canOpen(source, roles) {
  const section = getArea(source.go[0])?.sections.find((s) => s.id === source.go[1]);
  return Boolean(section && sectionVisible(section, roles));
}

export const SEARCH_SOURCES = [
  { id: "players", label: "Players", path: "/modules/squad-player-coordination/players", labelKeys: ["fullName"], subKeys: ["position", "status"], access: "squad", go: ["squad", "squad"], ctxKey: "playerId" },
  { id: "fixtures", label: "Fixtures", path: "/modules/fixture-matchweek-manager/fixtures", labelKeys: ["opponent", "competitionName"], subKeys: ["kickoffAt", "venue"], access: "matchweek", go: ["matchday", "match-centre", "fixture-centre"], ctxKey: "fixtureId" },
  { id: "staff", label: "Staff", path: "/modules/staff-management-human-resources/staff", labelKeys: ["fullName"], subKeys: ["jobTitle", "departmentName"], access: "people-academy", go: ["admin", "people"] },
  { id: "contracts", label: "Contracts", path: "/modules/contracts-transfers-registration/contracts", labelKeys: ["playerName", "title"], subKeys: ["status", "expiresOn"], access: "contracts", go: ["squad", "contracts"] },
  { id: "targets", label: "Recruitment targets", path: "/modules/recruitment-scouting-talent-identification/targets", labelKeys: ["playerName"], subKeys: ["position", "currentClub"], access: "recruitment", go: ["recruitment", "targets"] },
  { id: "facilities", label: "Facilities", path: "/modules/facilities-infrastructure-maintenance/facilities", labelKeys: ["name"], subKeys: ["facilityType", "location"], access: "club-operations", go: ["admin", "operations-hub"] },
  { id: "tasks", label: "Tasks", path: "/modules/communication-internal-collaboration/action-items", labelKeys: ["title"], subKeys: ["assigneeName", "status"], access: "administration", go: ["home", "my-actions"] },
  { id: "documents", label: "Club documents", path: "/modules/club-knowledge-standard-operating-procedures/documents", labelKeys: ["title"], subKeys: ["docType", "status"], access: "administration", go: ["admin", "administration"] },
];

const textOf = (item, keys) => keys.map((key) => item?.[key]).filter(Boolean).join(" ");

export function matches(item, source, term) {
  const haystack = `${textOf(item, source.labelKeys)} ${textOf(item, source.subKeys)}`.toLowerCase();
  return haystack.includes(term.toLowerCase());
}

export async function searchClub(term, roles = [], { perGroup = 5, request = apiRequest } = {}) {
  const trimmed = String(term || "").trim();
  if (trimmed.length < 2) return [];
  const sources = SEARCH_SOURCES.filter((source) => canSeePage(source.access, roles) && canOpen(source, roles));
  const settled = await Promise.all(
    sources.map(async (source) => {
      try {
        const payload = await request(`${source.path}${toQueryString({ search: trimmed, page: 1, pageSize: 50 })}`);
        const { items } = extractCollection(payload);
        const hits = items.filter((item) => matches(item, source, trimmed)).slice(0, perGroup);
        return { source, hits };
      } catch {
        return { source, hits: [], unavailable: true };
      }
    }),
  );
  return settled.filter((group) => group.hits.length);
}
