import type { Seed } from "./seed.types.ts";

const GOAL_CATEGORIES = [
  { key: "technical", label: "Technical" },
  { key: "tactical", label: "Tactical" },
  { key: "physical", label: "Physical" },
  { key: "mental", label: "Mental" },
  { key: "education", label: "Education" },
  { key: "wellbeing", label: "Wellbeing" },
] as const;

/** Development goal classifications (global reference data). */
export const seed: Seed = {
  id: "development-goal-categories",
  name: "Development goal categories",
  statements: GOAL_CATEGORIES.map((category, index) => ({
    text: `INSERT INTO academy_reference_data
             (club_id, domain, key, label, sort_order)
           VALUES (NULL, 'development_goal_category', $1, $2, $3)
           ON CONFLICT DO NOTHING`,
    params: [category.key, category.label, index],
  })),
};
