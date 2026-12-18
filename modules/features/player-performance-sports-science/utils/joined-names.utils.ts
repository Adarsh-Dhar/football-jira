/**
 * Display-name helpers for repository rows enriched by LEFT JOINs.
 *
 * Performance records only store foreign keys, so list/detail
 * queries join squad_players, fixt_fixtures and perf_fitness_tests
 * to expose human-readable names. These helpers turn the joined
 * snake_case columns into optional DTO fields; when a join finds no
 * row the fields stay undefined and UIs fall back to their generic
 * labels.
 */

export interface JoinedNameRow {
  player_name?: string | null;
  fixture_opponent?: string | null;
  fixture_kickoff_at?: string | Date | null;
  test_name?: string | null;
}

export function joinedPlayerName(row: JoinedNameRow): string | undefined {
  return row.player_name ?? undefined;
}

/** Fixture label: opponent plus kickoff date, e.g. "FC Norte · 2026-11-15". */
export function joinedFixtureName(row: JoinedNameRow): string | undefined {
  if (!row.fixture_opponent) return undefined;
  const raw = row.fixture_kickoff_at;
  if (raw === null || raw === undefined) return row.fixture_opponent;
  const kickoff = raw instanceof Date ? raw.toISOString() : String(raw);
  return `${row.fixture_opponent} · ${kickoff.slice(0, 10)}`;
}

export function joinedTestName(row: JoinedNameRow): string | undefined {
  return row.test_name ?? undefined;
}
