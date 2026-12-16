/**
 * Formation helpers for the tactical board. Pure functions so they
 * can be unit-tested without the Forge UI runtime.
 *
 * A formation string like "4-3-3" describes outfield lines; the
 * goalkeeper is always implied as the first row. Each outfield row
 * is evenly spaced across the pitch width and rows are spaced from
 * the opponent's goal (y = 0) to our goal (y = 100).
 */

export const DEFAULT_FORMATION = "4-3-3";

export const FORMATION_PRESETS = [
  { label: "4-4-2", value: "4-4-2" },
  { label: "4-3-3", value: "4-3-3" },
  { label: "4-2-3-1", value: "4-2-3-1" },
  { label: "3-5-2", value: "3-5-2" },
  { label: "5-3-2", value: "5-3-2" },
  { label: "4-1-4-1", value: "4-1-4-1" },
];

/**
 * Parse a formation string into an array of outfield row sizes.
 * Returns null when the string is not a valid formation (each
 * segment must be a positive integer and the rows must total 10
 * outfield players).
 */
export function parseFormation(formation) {
  const text = String(formation || "").trim();
  if (!text) return null;
  const parts = text.split(/[-\s]+/).filter(Boolean);
  const rows = [];
  for (const part of parts) {
    if (!/^\d+$/.test(part)) return null;
    const count = Number(part);
    if (count < 1 || count > 5) return null;
    rows.push(count);
  }
  if (rows.length === 0) return null;
  const outfield = rows.reduce((a, b) => a + b, 0);
  if (outfield !== 10) return null;
  return rows;
}

/**
 * Build the ordered list of pitch slots for a formation: one
 * goalkeeper slot followed by the outfield rows. Each slot gets
 * stable coordinates (x: 0-100 left->right, y: 0-100 opponent
 * goal -> own goal) so the lineup JSONB stores real positions.
 */
export function buildSlots(formation) {
  const rows = parseFormation(formation) ?? parseFormation(DEFAULT_FORMATION);
  const slots = [];
  // Goalkeeper sits on our goal line.
  slots.push({ key: "gk", row: 0, index: 0, x: 50, y: 92, line: "GK" });
  rows.forEach((count, rowIndex) => {
    // Outfield rows are spread between y=78 (nearest own goal) and
    // y=8 (nearest opponent goal); deeper lines sit closer to goal.
    const depthFromOwn = rows.length - rowIndex; // larger = deeper
    const y = 78 - ((depthFromOwn - 1) / Math.max(rows.length - 1, 1)) * 70;
    for (let i = 0; i < count; i += 1) {
      slots.push({
        key: `r${rowIndex + 1}-${i}`,
        row: rowIndex + 1,
        index: i,
        x: ((i + 1) / (count + 1)) * 100,
        y,
        line: `ROW${rowIndex + 1}`,
      });
    }
  });
  return slots;
}

/**
 * Map slot coordinates into the lineup payload coordinates used by
 * the backend schema (x/y on a 0-100 pitch).
 */
export function slotCoordinates(slot) {
  return { x: Math.round(slot.x), y: Math.round(slot.y) };
}
