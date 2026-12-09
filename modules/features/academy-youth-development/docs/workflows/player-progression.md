# Player Progression

## Entities

- `pathways` — defined progression routes with `stages` JSONB.
- `player_transitions` — proposed/applied stage moves.

## Flow

1. Pathway defined (e.g. Academy → Development → Performance).
2. Player's current stage tracked implicitly via transitions.
3. Coach/staff proposes a transition (from_stage → to_stage)
   with rationale.
4. Required approval recorded (`approved_by/at`); missing
   approval → 422 `ACADEMY_PATHWAY_APPROVAL_MISSING`.
5. On `effective_date`, transition → `completed`; team
   reassignment may follow.

## Rules

- Invalid stage/transition → 422
  `ACADEMY_PATHWAY_TRANSITION_INVALID` /
  `ACADEMY_PATHWAY_STAGE_INVALID`.
- Progression recommendations consider assessments, development
  progress and pathway criteria (`utils/academy/`).
- Guardian notification on confirmed transitions.
