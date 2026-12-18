/**
 * Display-name helpers for repository rows enriched by LEFT JOINs.
 * Officialing records only store foreign keys, so list/detail
 * queries join squad_players, fixt_fixtures and fixt_competitions
 * to expose human-readable names. Fields stay undefined when a
 * join finds no row.
 */

export interface JoinedNameRow {
  player_name?: string | null;
  competition_name?: string | null;
}

export function joinedPlayerName(row: JoinedNameRow): string | undefined {
  return row.player_name ?? undefined;
}

export function joinedCompetitionName(row: JoinedNameRow): string | undefined {
  return row.competition_name ?? undefined;
}
