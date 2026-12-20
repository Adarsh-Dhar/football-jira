export const migration = {
  id: "021_scout_evaluation_templates",
  name: "Position-specific scout evaluation templates and report attribute ratings",
  up: [
    // Versioned evaluation templates. Each club gets its own copies
    // seeded from the built-in positional defaults; a new version is
    // a new row so historical reports keep pointing at the template
    // snapshot they were scored against.
    `CREATE TABLE recruit_scout_evaluation_templates (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      position_key text NOT NULL,
      name text NOT NULL,
      version integer NOT NULL DEFAULT 1,
      description text,
      is_active boolean NOT NULL DEFAULT true,
      is_system boolean NOT NULL DEFAULT false,
      created_by uuid,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT recruit_scout_evaluation_templates_version_key
        UNIQUE (club_id, position_key, version),
      CONSTRAINT recruit_scout_evaluation_templates_club_id_id_key
        UNIQUE (club_id, id)
    )`,
    `CREATE INDEX recruit_scout_evaluation_templates_lookup_idx
       ON recruit_scout_evaluation_templates (club_id, position_key, is_active)`,

    `CREATE TABLE recruit_scout_evaluation_attributes (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      template_id uuid NOT NULL,
      attribute_key text NOT NULL,
      name text NOT NULL,
      category text NOT NULL DEFAULT 'general',
      description text,
      weight numeric(4,2) NOT NULL DEFAULT 1.00
        CHECK (weight >= 0 AND weight <= 10),
      sort_order integer NOT NULL DEFAULT 0,
      is_required boolean NOT NULL DEFAULT false,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT recruit_scout_evaluation_attributes_key
        UNIQUE (template_id, attribute_key),
      CONSTRAINT recruit_scout_evaluation_attributes_template_fk
        FOREIGN KEY (club_id, template_id)
        REFERENCES recruit_scout_evaluation_templates (club_id, id)
        ON DELETE CASCADE
    )`,
    `CREATE INDEX recruit_scout_evaluation_attributes_template_idx
       ON recruit_scout_evaluation_attributes (club_id, template_id, sort_order)`,

    // Reports gain a template pointer plus the computed weighted
    // score. The nine legacy rating columns stay for backward
    // compatibility; attribute-level answers live in the snapshot
    // table below so later template edits cannot rewrite history.
    `ALTER TABLE recruit_scouting_reports
       ADD COLUMN IF NOT EXISTS template_id uuid,
       ADD COLUMN IF NOT EXISTS template_version integer,
       ADD COLUMN IF NOT EXISTS template_position_key text,
       ADD COLUMN IF NOT EXISTS weighted_score numeric(5,2),
       ADD COLUMN IF NOT EXISTS evaluation_complete boolean
         NOT NULL DEFAULT false`,
    `CREATE INDEX IF NOT EXISTS recruit_scouting_reports_template_idx
       ON recruit_scouting_reports (club_id, template_id)`,
    // Composite key so attribute-rating rows can only reference a
    // report of the SAME club (same convention as migration 018).
    `ALTER TABLE recruit_scouting_reports
       ADD CONSTRAINT recruit_scouting_reports_club_id_id_key
       UNIQUE (club_id, id)`,

    // Snapshot of every attribute rating submitted against a report.
    // attribute_key/name/weight are copied at write time: deleting or
    // renaming a template attribute must never change what an old
    // report says.
    `CREATE TABLE recruit_scout_report_attribute_ratings (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      report_id uuid NOT NULL,
      template_attribute_id uuid,
      attribute_key text NOT NULL,
      attribute_name text NOT NULL,
      category text NOT NULL DEFAULT 'general',
      weight numeric(4,2) NOT NULL DEFAULT 1.00,
      rating smallint NOT NULL CHECK (rating BETWEEN 1 AND 10),
      comment text,
      created_at timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT recruit_scout_report_attribute_ratings_key
        UNIQUE (report_id, attribute_key),
      CONSTRAINT recruit_scout_report_attribute_ratings_report_fk
        FOREIGN KEY (club_id, report_id)
        REFERENCES recruit_scouting_reports (club_id, id)
        ON DELETE CASCADE
    )`,
    `CREATE INDEX recruit_scout_report_attribute_ratings_report_idx
       ON recruit_scout_report_attribute_ratings (club_id, report_id)`,
  ],
  down: [
    `DROP TABLE IF EXISTS recruit_scout_report_attribute_ratings`,
    `ALTER TABLE recruit_scouting_reports
       DROP CONSTRAINT IF EXISTS recruit_scouting_reports_club_id_id_key`,
    `DROP INDEX IF EXISTS recruit_scouting_reports_template_idx`,
    `ALTER TABLE recruit_scouting_reports
       DROP COLUMN IF EXISTS evaluation_complete,
       DROP COLUMN IF EXISTS weighted_score,
       DROP COLUMN IF EXISTS template_position_key,
       DROP COLUMN IF EXISTS template_version,
       DROP COLUMN IF EXISTS template_id`,
    `DROP TABLE IF EXISTS recruit_scout_evaluation_attributes`,
    `DROP TABLE IF EXISTS recruit_scout_evaluation_templates`,
  ],
} as const;
