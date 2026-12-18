/**
 * Display-name helpers for repository rows enriched by LEFT JOINs.
 *
 * Fixture/matchweek records only store foreign keys, so list/detail
 * queries join fixt_competitions, fixt_matchweeks, fixt_fixtures and
 * squad_players to expose human-readable names. These helpers turn
 * the joined snake_case columns into optional DTO fields; when a
 * join finds no row the fields stay undefined and UIs fall back to
 * their generic labels.
 */

export interface JoinedNameRow {
  player_name?: string | null;
  competition_name?: string | null;
  matchweek_label?: string | null;
  fixture_opponent?: string | null;
  fixture_kickoff_at?: string | Date | null;
}

export function joinedPlayerName(row: JoinedNameRow): string | undefined {
  return row.player_name ?? undefined;
}

export function joinedCompetitionName(row: JoinedNameRow): string | undefined {
  return row.competition_name ?? undefined;
}

export function joinedMatchweekName(row: JoinedNameRow): string | undefined {
  return row.matchweek_label ?? undefined;
}

/** Fixture label: opponent plus kickoff date, e.g. "FC Norte · 2026-11-15". */
export function joinedFixtureName(row: JoinedNameRow): string | undefined {
  if (!row.fixture_opponent) return undefined;
  const raw = row.fixture_kickoff_at;
  if (raw === null || raw === undefined) return row.fixture_opponent;
  const kickoff = raw instanceof Date ? raw.toISOString() : String(raw);
  return `${row.fixture_opponent} · ${kickoff.slice(0, 10)}`;
}
