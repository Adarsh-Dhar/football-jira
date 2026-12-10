# Entity relationships — club knowledge standard operating procedures

Domain tables relate through `uuid` foreign keys (e.g. order →
item, issue → item). Cross-module references are by id only —
no foreign key crosses a module boundary; referential checks are
enforced at the service layer.

`club_id` on every table scopes rows to a tenant; the app role is
additionally constrained by row-level security policies installed
by `modules/db/rls.ts`.
