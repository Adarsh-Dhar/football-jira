import type { Seed } from "./seed.types.ts";

const TEAM_CATEGORIES = [
  { key: "academy", label: "Academy" },
  { key: "development", label: "Development" },
  { key: "performance", label: "Performance" },
  { key: "squad", label: "First Team / Squad" },
] as const;

/** Team classifications (global reference data). */
export const seed: Seed = {
  id: "team-categories",
  name: "Team categories",
  statements: TEAM_CATEGORIES.map((category, index) => ({
    text: `INSERT INTO academy_reference_data
             (club_id, domain, key, label, sort_order)
           VALUES (NULL, 'team_category', $1, $2, $3)
           ON CONFLICT DO NOTHING`,
    params: [category.key, category.label, index],
  })),
};
