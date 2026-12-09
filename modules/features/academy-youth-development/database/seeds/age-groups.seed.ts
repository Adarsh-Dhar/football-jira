import type { Seed } from "./seed.types.ts";

interface AgeGroup {
  key: string;
  minAge: number;
  maxAge: number;
}

const AGE_GROUPS: AgeGroup[] = [
  { key: "U7", minAge: 6, maxAge: 7 },
  { key: "U8", minAge: 7, maxAge: 8 },
  { key: "U9", minAge: 8, maxAge: 9 },
  { key: "U10", minAge: 9, maxAge: 10 },
  { key: "U11", minAge: 10, maxAge: 11 },
  { key: "U12", minAge: 11, maxAge: 12 },
  { key: "U13", minAge: 12, maxAge: 13 },
  { key: "U14", minAge: 13, maxAge: 14 },
  { key: "U15", minAge: 14, maxAge: 15 },
  { key: "U16", minAge: 15, maxAge: 16 },
  { key: "U17", minAge: 16, maxAge: 17 },
  { key: "U18", minAge: 17, maxAge: 18 },
  { key: "U19", minAge: 18, maxAge: 19 },
  { key: "U21", minAge: 19, maxAge: 21 },
  { key: "U23", minAge: 21, maxAge: 23 },
];

/** Academy age-group categories (global reference data). */
export const seed: Seed = {
  id: "age-groups",
  name: "Academy age groups",
  statements: AGE_GROUPS.map((group, index) => ({
    text: `INSERT INTO academy_reference_data
             (club_id, domain, key, label, sort_order, attributes)
           VALUES (NULL, 'age_group', $1, $2, $3, $4::jsonb)
           ON CONFLICT DO NOTHING`,
    params: [
      group.key,
      `Under ${group.key.slice(1)}`,
      index,
      JSON.stringify({ minAge: group.minAge, maxAge: group.maxAge }),
    ],
  })),
};
