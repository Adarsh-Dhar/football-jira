# Guardian Registration

## Flow

1. Guardian profile created/updated via `/guardians` (staff or
   self-service depending on IdP roles).
2. Relationship established via `player_guardians`
   (`relationship`, `is_primary`, `can_collect`,
   `can_consent`, `active`).
3. Guardian links to a user account (`guardians.user_id`) so
   `req.auth.guardianId` resolves on login.
4. Duplicate guard per `(club_id, email)` is rejected (unique
   index).

## Rules

- A player may have multiple guardians; exactly one should be
  primary for communications.
- `can_collect` gates event/collection permissions;
  `can_consent` gates consent actions.
- Deactivating a relationship (`active=false`) revokes access
  without deleting history.
