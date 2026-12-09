import type { Seed } from "./seed.types.ts";

const ASSESSMENT_CATEGORIES = [
  { key: "technical", label: "Technical" },
  { key: "tactical", label: "Tactical" },
  { key: "physical", label: "Physical" },
  { key: "psychological", label: "Psychological" },
  { key: "goalkeeping", label: "Goalkeeping" },
] as const;

/** Assessment categories (global reference data). */
export const seed: Seed = {
  id: "assessment-categories",
  name: "Assessment categories",
  statements: ASSESSMENT_CATEGORIES.map((category, index) => ({
    text: `INSERT INTO academy_reference_data
             (club_id, domain, key, label, sort_order)
           VALUES (NULL, 'assessment_category', $1, $2, $3)
           ON CONFLICT DO NOTHING`,
    params: [category.key, category.label, index],
  })),
};
