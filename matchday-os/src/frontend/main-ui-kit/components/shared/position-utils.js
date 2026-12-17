/**
 * Shared player-position helpers. Positions are stored as free
 * text ("GK", "CB", "CM", ... or combinations like "ST, GK"), so
 * matching is done on normalised upper-case codes. Mirrors
 * positionCodes() in the backend formation catalogue
 * (modules/features/fixture-matchweek-manager/utils/formations.ts)
 * - keep the two in sync.
 */

/** Long-form position names mapped onto the short codes. */
const POSITION_ALIASES = {
  GOALKEEPER: "GK",
  STRIKER: "ST",
  CENTERBACK: "CB",
  CENTREBACK: "CB",
};

/**
 * Normalise a free-text player position into comparable codes.
 * The value is split on non-alphanumerics so multi-position strings
 * ("ST, GK", "ST · GK") yield every code; the whole string and
 * two-word joins are tried as well so aliases like "centre back"
 * resolve to CB.
 */
export function positionCodes(position) {
  const raw = String(position ?? "").trim().toUpperCase();
  if (!raw) return [];
  const codes = new Set();
  const add = (value) => {
    const code = POSITION_ALIASES[value] ?? value;
    if (code) codes.add(code);
  };
  add(raw);
  const tokens = raw.split(/[^A-Z0-9]+/).filter(Boolean);
  for (const token of tokens) add(token);
  if (tokens.length === 2) add(tokens.join(""));
  return [...codes];
}
