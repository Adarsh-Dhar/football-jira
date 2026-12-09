export const migration = {
  id: "001_create_clubs",
  name: "Create clubs",
  up: [
    `CREATE TABLE clubs (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      name text NOT NULL,
      slug text NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT clubs_slug_unique UNIQUE (slug)
    )`,
  ],
  down: ["DROP TABLE IF EXISTS clubs"],
} as const;
