/**
 * Display-name helpers for repository rows enriched by LEFT JOINs.
 *
 * Coaching records only store foreign keys, so list/detail queries
 * join coach_sessions, squad_players and academy_coaches to expose
 * human-readable names. These helpers turn the joined snake_case
 * columns into optional DTO fields; when a join finds no row the
 * fields stay undefined and UIs fall back to their generic labels.
 */

export interface JoinedNameRow {
  session_name?: string | null;
  player_name?: string | null;
  coach_name?: string | null;
}

export function joinedSessionName(row: JoinedNameRow): string | undefined {
  return row.session_name ?? undefined;
}

export function joinedPlayerName(row: JoinedNameRow): string | undefined {
  return row.player_name ?? undefined;
}

export function joinedCoachName(row: JoinedNameRow): string | undefined {
  return row.coach_name ?? undefined;
}
