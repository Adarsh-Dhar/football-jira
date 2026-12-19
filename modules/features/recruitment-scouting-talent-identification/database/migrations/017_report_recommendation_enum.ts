export const migration = {
  id: "017_report_recommendation_enum",
  name: "Constrain scouting report recommendation to a fixed set",
  up: [
    `ALTER TABLE recruit_scouting_reports
       ADD COLUMN IF NOT EXISTS recommendation_note text`,
    // Keep any legacy free text that is not a valid choice.
    `UPDATE recruit_scouting_reports
        SET recommendation_note = recommendation
      WHERE recommendation IS NOT NULL
        AND recommendation NOT IN ('recommend', 'monitor', 'do_not_recommend')`,
    // Map obvious legacy spellings onto the enum.
    `UPDATE recruit_scouting_reports
        SET recommendation = CASE lower(btrim(recommendation))
              WHEN 'recommend' THEN 'recommend'
              WHEN 'monitor' THEN 'monitor'
              WHEN 'monitor further' THEN 'monitor'
              WHEN 'do not recommend' THEN 'do_not_recommend'
              WHEN 'do_not_recommend' THEN 'do_not_recommend'
              ELSE NULL END
      WHERE recommendation IS NOT NULL`,
    `ALTER TABLE recruit_scouting_reports
       ADD CONSTRAINT recruit_scouting_reports_recommendation_check
       CHECK (recommendation IS NULL
              OR recommendation IN ('recommend', 'monitor', 'do_not_recommend'))`,
  ],
  down: [
    `ALTER TABLE recruit_scouting_reports
       DROP CONSTRAINT IF EXISTS recruit_scouting_reports_recommendation_check`,
    `UPDATE recruit_scouting_reports
        SET recommendation = COALESCE(recommendation_note, recommendation)
      WHERE recommendation_note IS NOT NULL`,
    `ALTER TABLE recruit_scouting_reports
       DROP COLUMN IF EXISTS recommendation_note`,
  ],
} as const;
