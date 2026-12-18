/**
 * Display-name helpers for repository rows enriched by LEFT JOINs.
 *
 * Suspension/eligibility records only store foreign keys, so
 * list/detail queries join squad_players, elig_suspensions and
 * fixt_fixtures/fixt_competitions to expose human-readable names.
 * These helpers turn the joined snake_case columns into optional
 * DTO fields; when a join finds no row the fields stay undefined
 * and UIs fall back to their generic labels.
 */

export interface JoinedNameRow {
  player_name?: string | null;
  suspension_competition?: string | null;
  fixture_opponent?: string | null;
  fixture_kickoff_at?: string | Date | null;
  competition_name?: string | null;
}

export function joinedPlayerName(row: JoinedNameRow): string | undefined {
  return row.player_name ?? undefined;
}

/**
 * Suspensions have no name of their own; the useful label is the
 * suspended player plus the competition, e.g. "Gonçalo Reis ·
 * Demo Premier Division".
 */
export function joinedSuspensionName(row: JoinedNameRow): string | undefined {
  if (!row.player_name) return undefined;
  return row.suspension_competition
    ? `${row.player_name} · ${row.suspension_competition}`
    : row.player_name;
}

/** Fixture label: opponent plus kickoff date, e.g. "FC Norte · 2026-11-15". */
export function joinedFixtureName(row: JoinedNameRow): string | undefined {
  if (!row.fixture_opponent) return undefined;
  const raw = row.fixture_kickoff_at;
  if (raw === null || raw === undefined) return row.fixture_opponent;
  const kickoff = raw instanceof Date ? raw.toISOString() : String(raw);
  return `${row.fixture_opponent} · ${kickoff.slice(0, 10)}`;
}

export function joinedCompetitionName(row: JoinedNameRow): string | undefined {
  return row.competition_name ?? undefined;
}
