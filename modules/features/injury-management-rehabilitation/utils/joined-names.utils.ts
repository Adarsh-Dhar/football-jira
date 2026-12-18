/**
 * Display-name helpers for repository rows enriched by LEFT JOINs.
 *
 * Child records (assessments, plans, sessions, milestones, ...) only
 * store foreign keys, so list/detail queries join squad_players and
 * injury_injuries to expose human-readable names. These helpers turn
 * the joined snake_case columns into optional DTO fields; when the
 * join finds no row the fields stay undefined and UIs fall back to
 * their generic labels.
 */

export interface JoinedNameRow {
  player_name?: string | null;
  injury_occurred_on?: string | Date | null;
  rehab_plan_name?: string | null;
}

export function joinedPlayerName(row: JoinedNameRow): string | undefined {
  return row.player_name ?? undefined;
}

/**
 * Injuries have no name of their own; the useful label is the affected
 * player plus the injury date, e.g. "Carlos Rocha · 2026-11-28".
 */
export function joinedInjuryName(row: JoinedNameRow): string | undefined {
  if (!row.player_name) return undefined;
  const raw = row.injury_occurred_on;
  if (raw === null || raw === undefined) return row.player_name;
  const occurred =
    raw instanceof Date ? raw.toISOString() : String(raw);
  return `${row.player_name} · ${occurred.slice(0, 10)}`;
}
