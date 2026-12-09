# Team Assignment

## Entities

- `academy_teams` — name, age_group, category, season.
- `team_players` — roster membership with `jersey_number`,
  `role`, `joined_at`/`left_at`.
- `coach_team_assignments` — coach↔team with role and dates.

## Flow

1. Team created for a season/age group.
2. Players assigned (bulk or individual); unique
   `(team_id, player_id)` prevents duplicates while active.
3. Departure sets `left_at` (history retained).
4. Coaches assigned with role (head_coach etc.); qualification
   verification may be required (`coach_qualifications.verified`).

## Rules

- Roster conflicts → 409 `ACADEMY_TEAM_ASSIGNMENT_CONFLICT`.
- Invalid rosters (size/age rules) → 422
  `ACADEMY_TEAM_INVALID_ROSTER` — limits are policy-configured.
- Assignments emit `events/teams.events.ts`.
