# Player Development

## Entities

- `development_plans` — per-player plan over a period.
- `development_goals` — categorized goals, `progress` 0–100,
  status workflow.
- `development_reviews` — periodic coach reviews with
  strengths/areas/next steps.

## Flow

1. Coach creates a plan for a player (optionally per team
   cohort via `utils/academy/development-progress.utils.ts`).
2. Goals added under categories (technical, tactical, physical,
   mental, education, wellbeing — see
   `seeds/development-goal-categories.seed.ts`).
3. Progress updated through the season; reviews scheduled
   periodically.
4. Plan completion/archival preserves history for progression
   decisions.

## Rules

- Goal transitions validated → 422
  `ACADEMY_DEVELOPMENT_GOAL_TRANSITION_INVALID`.
- Overdue reviews flagged → 422
  `ACADEMY_DEVELOPMENT_REVIEW_OVERDUE` (jobs may auto-detect).
- Guardians can read their ward's plan subject to consent.
