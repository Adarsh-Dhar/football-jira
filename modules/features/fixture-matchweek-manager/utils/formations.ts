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
