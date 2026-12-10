import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import type { Seed, SeedContext } from "./seed.types.ts";

interface RuleSetTemplate {
  competition: string;
  ruleVersion: string;
  yellowThreshold: number;
  banMatches: number;
  note: string;
}

/**
 * Versioned accumulation rule templates. Competition
 * regulations differ, so thresholds and ban lengths live in
 * versioned elig_threshold_rules rows - never hard-coded.
 * These templates are seeded as ACTIVE rule sets for the
 * seed-context club (dev/test only); production clubs create
 * and approve their own rule versions through the API.
 */
const RULE_SET_TEMPLATES: readonly RuleSetTemplate[] = [
  {
    competition: "league",
    ruleVersion: "2025-26.v1",
    yellowThreshold: 5,
    banMatches: 1,
    note: "Five yellows in a competition season = one-match ban",
  },
  {
    competition: "cup",
    ruleVersion: "2025-26.v1",
    yellowThreshold: 4,
    banMatches: 1,
    note: "Four yellows in a cup competition = one-match ban",
  },
  {
    competition: "friendly",
    ruleVersion: "2025-26.v1",
    yellowThreshold: 3,
    banMatches: 1,
    note: "Three yellows in friendlies = one-match ban",
  },
];

export const seed: Seed = {
  id: "elig-threshold-rule-templates",
  name: "Versioned competition threshold rule templates",
  statements: (ctx: SeedContext) => {
    if (!ctx.clubId) {
      return [];
    }
    return RULE_SET_TEMPLATES.map((template) => ({
      text: `INSERT INTO elig_threshold_rules
               (club_id, competition, rule_version,
                yellow_threshold, ban_matches, status)
             VALUES ($1, $2, $3, $4, $5, 'active')
             ON CONFLICT DO NOTHING`,
      params: [
        ctx.clubId,
        template.competition,
        template.ruleVersion,
        template.yellowThreshold,
        template.banMatches,
      ],
    }));
  },
};

export { RULE_SET_TEMPLATES };
