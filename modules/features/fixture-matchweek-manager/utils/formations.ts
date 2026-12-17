/**
 * Server-side formation catalogue - the authoritative definition of
 * which pitch slots a team sheet may use. The frontend renders the
 * same shapes, but validation NEVER trusts the client: starter
 * counts, slot names and substitute limits are all derived here.
 *
 * Formations are declared as rows of slot labels (top row =
 * goalkeeper, bottom row = attack). Labels may repeat (two CBs,
 * two STs); each physical slot gets a unique persisted role by
 * suffixing duplicates ("CB", "CB2", "ST", "ST2") - the same rule
 * the selection UI applies, so a saved sheet round-trips cleanly.
 */

export interface FormationSlot {
  /** Short label rendered on the pitch ("CB", "ST"). */
  label: string;
  /** Unique persisted role stored on the squad row ("CB2", "ST2"). */
  role: string;
}

export interface FormationDefinition {
  /** Catalogue key submitted as `formation` ("4-3-3"). */
  name: string;
  /** Pitch rows, top (GK) to bottom (attack). */
  rows: readonly (readonly string[])[];
  /** Flattened slots in row order. */
  slots: readonly FormationSlot[];
  /** Number of pitch starters - always slots.length. */
  starterCount: number;
  /** Ordered unique role names for validation. */
  roles: readonly string[];
}

const FORMATION_ROWS: Record<string, readonly (readonly string[])[]> = {
  "4-4-2": [
    ["GK"],
    ["RB", "CB", "CB", "LB"],
    ["RM", "CM", "CM", "LM"],
    ["ST", "ST"],
  ],
  "4-3-3": [
    ["GK"],
    ["RB", "CB", "CB", "LB"],
    ["CM", "CM", "CM"],
    ["RW", "ST", "LW"],
  ],
  "3-5-2": [
    ["GK"],
    ["CB", "CB", "CB"],
    ["RWB", "CM", "CM", "CM", "LWB"],
    ["ST", "ST"],
  ],
  "4-2-3-1": [
    ["GK"],
    ["RB", "CB", "CB", "LB"],
    ["CDM", "CDM"],
    ["CAM", "RW", "LW"],
    ["ST"],
  ],
};

function uniqueRoles(
  rows: readonly (readonly string[])[],
): FormationSlot[] {
  const seen = new Map<string, number>();
  const slots: FormationSlot[] = [];
  for (const row of rows) {
    for (const label of row) {
      const count = (seen.get(label) ?? 0) + 1;
      seen.set(label, count);
      slots.push({
        label,
        role: count === 1 ? label : `${label}${count}`,
      });
    }
  }
  return slots;
}

function defineFormation(
  name: string,
  rows: readonly (readonly string[])[],
): FormationDefinition {
  const slots = uniqueRoles(rows);
  return {
    name,
    rows,
    slots,
    starterCount: slots.length,
    roles: slots.map((s) => s.role),
  };
}

/** The built-in catalogue. Extend by passing a custom list to the service. */
export const FORMATION_CATALOGUE: readonly FormationDefinition[] =
  Object.entries(FORMATION_ROWS).map(([name, rows]) =>
    defineFormation(name, rows),
  );

const BY_NAME = new Map(FORMATION_CATALOGUE.map((f) => [f.name, f]));

export function getFormation(
  name: string | null | undefined,
): FormationDefinition | null {
  if (!name) return null;
  return BY_NAME.get(name) ?? null;
}

export function isFormationName(name: string): boolean {
  return BY_NAME.has(name);
}

export function listFormationNames(): string[] {
  return FORMATION_CATALOGUE.map((f) => f.name);
}

/**
 * Player `position` codes allowed in each pitch slot label. Player
 * positions are stored as free-text codes ("GK", "CB", "CM", ...)
 * and matching is done on the normalised upper-case value. This is
 * the server-side mirror of the selection UI's SLOT_POSITIONS -
 * the backend is the authority, the UI filter is only a convenience.
 */
export const SLOT_POSITION_CODES: Record<string, readonly string[]> = {
  GK: ["GK"],
  RB: ["RB"],
  CB: ["CB"],
  LB: ["LB"],
  RWB: ["RB", "RW"],
  LWB: ["LB", "LW"],
  CDM: ["CDM", "CM"],
  CM: ["CM", "CDM", "CAM"],
  CAM: ["CAM", "CM"],
  RM: ["RW", "LW", "RB", "LB"],
  LM: ["RW", "LW", "RB", "LB"],
  RW: ["RW", "LW"],
  LW: ["RW", "LW"],
  ST: ["ST", "CAM"],
};

/**
 * Long-form position names mapped onto the short codes above, so a
 * free-text value like "Goalkeeper" or "Striker" still resolves.
 */
const POSITION_ALIASES: Record<string, string> = {
  GOALKEEPER: "GK",
  STRIKER: "ST",
  CENTERBACK: "CB",
  CENTREBACK: "CB",
};

/**
 * Normalise a free-text player position into comparable codes.
 * Positions may hold several codes ("ST, GK", "ST · GK"), so the
 * value is split on non-alphanumerics and every token is kept; the
 * whole string and two-word joins are tried as well so aliases like
 * "centre back" resolve to CB.
 */
export function positionCodes(
  position: string | null | undefined,
): string[] {
  const raw = String(position ?? "").trim().toUpperCase();
  if (!raw) return [];
  const codes = new Set<string>();
  const add = (value: string) => {
    const code = POSITION_ALIASES[value] ?? value;
    if (code) codes.add(code);
  };
  add(raw);
  const tokens = raw.split(/[^A-Z0-9]+/).filter(Boolean);
  for (const token of tokens) add(token);
  if (tokens.length === 2) add(tokens.join(""));
  return [...codes];
}

/**
 * Whether a player with the given recorded position may fill a
 * pitch slot label. Players with no recorded position may fill any
 * outfield slot but never the goalkeeper slot; unknown slot labels
 * accept anyone (the formation catalogue is the real gate).
 */
export function slotAcceptsPosition(
  slotLabel: string,
  position: string | null | undefined,
): boolean {
  const allowed = SLOT_POSITION_CODES[slotLabel];
  if (!allowed) return true;
  const codes = positionCodes(position);
  if (codes.length === 0) return slotLabel !== "GK";
  return codes.some((code) => allowed.includes(code));
}
