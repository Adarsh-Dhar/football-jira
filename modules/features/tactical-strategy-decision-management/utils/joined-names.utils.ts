/**
 * Display-name helpers for repository rows enriched by LEFT JOINs.
 *
 * Tactical records only store foreign keys, so list/detail queries
 * join fixt_fixtures, tact_game_plans, squad_players and hr_staff to
 * expose human-readable names. These helpers turn the joined
 * snake_case columns into optional DTO fields; when a join finds no
 * row the fields stay undefined and UIs fall back to their generic
 * labels.
 */

export interface JoinedNameRow {
  player_name?: string | null;
  fixture_opponent?: string | null;
  fixture_kickoff_at?: string | Date | null;
  game_plan_title?: string | null;
  decision_maker_name?: string | null;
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

export function joinedGamePlanName(row: JoinedNameRow): string | undefined {
  return row.game_plan_title ?? undefined;
}

export function joinedDecisionMakerName(row: JoinedNameRow): string | undefined {
  return row.decision_maker_name ?? undefined;
}
