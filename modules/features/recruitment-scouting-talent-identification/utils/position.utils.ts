// Position grouping for Scout Intelligence. Squad players, recruit
// targets and squad plans all store `position` as free text, so the
// positional analyst normalises that text into the same broad groups
// the Squad depth chart uses. The mapping is intentionally
// conservative: anything unrecognised lands in OTHER rather than
// being forced into a football position.

export const POSITION_GROUPS = [
  "GK",
  "DEF",
  "MID",
  "FWD",
  "OTHER",
  "UNKNOWN",
] as const;

export type PositionGroup = (typeof POSITION_GROUPS)[number];

const GROUP_PATTERNS: ReadonlyArray<readonly [PositionGroup, RegExp]> = [
  ["GK", /goal|gk|keeper/i],
  [
    "DEF",
    /def|full.?back|centre.?back|center.?back|central defender|wing.?back|\bcb\b|\brb\b|\blb\b|\brwb\b|\blwb\b/i,
  ],
  [
    "MID",
    /mid|central midfielder|centre midfielder|center midfielder|\bcm\b|\bcam\b|\bcdm\b|\brm\b|\blm\b/i,
  ],
  [
    "FWD",
    /striker|forward|fwd|winger|attacker|wing|target man|second striker|supporting forward|\bst\b|\bcf\b|\brw\b|\blw\b|\bwg\b/i,
  ],
];

/** Broad squad group for a free-text position, or UNKNOWN when blank. */
export function positionGroup(position: string | null | undefined): PositionGroup {
  const value = position?.trim();
  if (!value) return "UNKNOWN";
  for (const [group, pattern] of GROUP_PATTERNS) {
    if (pattern.test(value)) return group;
  }
  return "OTHER";
}

/** Lower-cased, whitespace-normalised position used for exact matching. */
export function normalizePosition(position: string | null | undefined): string | null {
  const value = position?.trim().toLowerCase().replace(/\s+/g, " ");
  return value ? value : null;
}

/**
 * Squad-plan rows use `position` as a requirement label. "all"/blank
 * means the plan is not position-specific, so it must not create a
 * positional gap by itself.
 */
export function requirementGroup(position: string | null | undefined): PositionGroup | null {
  const value = position?.trim();
  if (!value || /^(all|any|general|any position)$/i.test(value)) return null;
  return positionGroup(value);
}
