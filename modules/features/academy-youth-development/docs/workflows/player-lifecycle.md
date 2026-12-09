# Player Lifecycle

## States

`active` → `inactive` → `withdrawn` / `graduated`
(transitions validated in service layer; invalid moves →
`ACADEMY_PLAYER_INVALID_STATUS` 422).

## Flow

1. **Create** — staff creates a player record (name, DOB).
   Guardians are linked separately via `/guardians`.
2. **Enrol** — player joins teams via `/teams` roster or
   `/pathways` progression.
3. **Develop** — development plans, assessments and attendance
   accumulate under the player.
4. **Register** — season registration via `/registrations`.
5. **Exit** — status change to withdrawn/graduated; team
   memberships get `left_at`; history is preserved.

## Rules

- Player access for guardians requires active
  `player_guardians` relationship plus consent where required.
- Status changes are audited and emit domain events
  (`events/players.events.ts`).
