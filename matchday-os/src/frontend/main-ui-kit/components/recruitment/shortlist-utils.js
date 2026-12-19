// Pure helpers for the SCOUT DESK Shortlists workspace (membership and
// player comparison). No React/Forge imports so they are unit-testable.
// Every comparison figure shown comes from the backend's compare
// endpoint, which derives it from submitted scouting reports.

import { targetName } from "./player-utils";

export const MAX_COMPARE = 6;
export const MIN_COMPARE = 2;

export const RATING_LABELS = [
  { key: "firstTouch", label: "First touch" },
  { key: "passing", label: "Passing" },
  { key: "dribbling", label: "Dribbling" },
  { key: "finishing", label: "Finishing" },
  { key: "tacticalUnderstanding", label: "Tactical understanding" },
  { key: "physical", label: "Physical" },
  { key: "mental", label: "Mental" },
  { key: "positionalSuitability", label: "Positional suitability" },
  { key: "potential", label: "Potential" },
];

const RECOMMENDATION_LABELS = {
  recommend: "Recommend",
  monitor: "Monitor further",
  do_not_recommend: "Do not recommend",
};

export function recommendationLabel(value) {
  return RECOMMENDATION_LABELS[value] || "—";
}

/** Players not yet on the shortlist, sorted by name. */
export function addablePlayers(targets = [], members = []) {
  const onList = new Set(members.map((m) => m.targetId));
  return targets
    .filter((t) => t && t.id && !onList.has(t.id))
    .sort((a, b) => targetName(a).localeCompare(targetName(b)));
}

/** Option list for the "add player" select. */
export function playerOptions(players = []) {
  return players.map((t) => ({
    label: [targetName(t), t.position, t.currentClub].filter(Boolean).join(" · "),
    value: t.id,
  }));
}

/** Toggle one player in the comparison selection, capped at MAX_COMPARE. */
export function toggleSelection(selected = [], id, max = MAX_COMPARE) {
  if (selected.includes(id)) return selected.filter((x) => x !== id);
  if (selected.length >= max) return selected;
  return [...selected, id];
}

/** Drop selected ids that are no longer members (e.g. after a removal). */
export function pruneSelection(selected = [], members = []) {
  const ids = new Set(members.map((m) => m.targetId));
  return selected.filter((id) => ids.has(id));
}

export function canCompare(selected = []) {
  return selected.length >= MIN_COMPARE && selected.length <= MAX_COMPARE;
}

/** "7.5 (2)" - the average and how many reports it rests on - or "—". */
export function ratingText(summary) {
  if (!summary || summary.average === null || summary.average === undefined) return "—";
  return `${summary.average} (${summary.count})`;
}

/**
 * Turns the compare payload into table rows: one per rating plus an
 * overall row. A cell is flagged `leader` when that player has the
 * top average for the attribute and `wide` when scouts disagree.
 */
export function comparisonRows(data) {
  const players = data?.players ?? [];
  const leaders = data?.leaders ?? {};
  const rows = RATING_LABELS.map(({ key, label }) => ({
    key,
    label,
    cells: players.map((p) => {
      const summary = p.ratings?.[key];
      return {
        targetId: p.targetId,
        text: ratingText(summary),
        leader: (leaders[key] ?? []).includes(p.targetId) && players.length > 1,
        wide: (summary?.spread ?? 0) >= 3,
      };
    }),
  }));
  rows.push({
    key: "overall",
    label: "Overall average",
    cells: players.map((p) => ({
      targetId: p.targetId,
      text: p.overallAverage === null || p.overallAverage === undefined ? "—" : String(p.overallAverage),
      leader: false,
      wide: false,
    })),
  });
  return rows;
}

/** "2 recommend · 1 monitor" tally line for one compared player. */
export function recommendationTally(player) {
  const r = player?.recommendations;
  if (!r) return "No submitted reports";
  const parts = [];
  if (r.recommend) parts.push(`${r.recommend} recommend`);
  if (r.monitor) parts.push(`${r.monitor} monitor`);
  if (r.do_not_recommend) parts.push(`${r.do_not_recommend} do not recommend`);
  return parts.length ? parts.join(" · ") : "No submitted reports";
}
