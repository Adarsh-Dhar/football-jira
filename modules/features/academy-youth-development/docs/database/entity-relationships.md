# Entity Relationships

```
academy_players ─┬─< player_guardians >─ guardians
                 ├─< guardian_consents >─ guardians
                 ├─< team_players >───── academy_teams
                 ├─< session_participants >─ training_sessions
                 ├─< attendance_records >─── training_sessions
                 ├─< development_plans ─< development_goals
                 │                    └─< development_reviews
                 ├─< assessments >────────── assessment_templates
                 ├─< trials
                 ├─< registrations
                 ├─< contracts
                 └─< player_transitions >─── pathways

academy_teams ──< team_players
             ──< coach_team_assignments >── academy_coaches
             ──< training_sessions
             ──< training_plans

academy_coaches ──< coach_qualifications
                ──< coach_team_assignments
                ──< development_plans (coach_id)

academy_events ──< event_participants (player | guardian | staff)

documents ── owner_type/owner_id → player|guardian|coach|team|
            contract|registration|case
```

## Notes

- `player_guardians` is the join that drives guardian access
  checks (`middleware/check-guardian-access.ts`).
- `guardian_consents` gates child-data operations through
  `middleware/verify-guardian-consent.ts`.
- `contracts.registration_id`, `assessments.template_id` and
  `player_transitions.pathway_id` are optional soft links.
- Polymorphic links (`documents.owner_*`,
  `event_participants.participant_*`) are validated in the
  service layer; no DB-level FK is possible.
- `event_outbox` and `idempotency_records` are infrastructure
  tables shared by pattern, not domain entities.
