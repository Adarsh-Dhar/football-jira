# Assessment Workflow

## Entities

- `assessment_templates` — versioned criteria/rubrics;
  `club_id` NULL = global template.
- `assessments` — instances scored against a template.

## Flow

1. Assessor picks an active template (optionally age-group
   filtered).
2. Assessment created for a player on a date.
3. Scores recorded per criterion into `results` JSONB;
   `overall_score` computed.
4. Status: draft → submitted → reviewed → archived.

## Rules

- Unavailable/inactive template → 422
  `ACADEMY_ASSESSMENT_TEMPLATE_UNAVAILABLE`.
- Missing assessor → 422 `ACADEMY_ASSESSMENT_MISSING_ASSESSOR`.
- Results feed pathway recommendations and reports.
