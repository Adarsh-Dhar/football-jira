# SCOUT DESK — Phases 1–6 fixes

Closes the open items from the Phases 1–6 review.

## Blocking for the acceptance test
1. **Scouts can submit their own reports.** New author-level permission
   `recruit.restricted.scouting-reports.submit`. Create, edit-own-draft and
   submit accept it *or* `…manage`. The `staff` role bundle grants it
   explicitly (`modules/shared/permissions/roles.ts`).
2. **Scout ↔ login linking UI.** Configuration → *Scout accounts* (admin
   only) links a staff record to a club member's login. New
   `GET /scouts/members` (manage permission) lists active club members.
   An unlinked scout sees a warning on *My assignments*.

## Phase 6 gaps
3. **Recommendation is an enum**: `recommend | monitor | do_not_recommend`,
   enforced by the zod schema and a DB CHECK (migration 017). Legacy free text
   is preserved in the new `recommendation_note` column.
4. **Grouped report form**: five sections (Player and assignment, Technical,
   Other assessment, Scout observations, Recommendation), 1–10 pick lists.
   `FormRenderer` gains a `section` field type (heading only, no value).
5. **Ratings**: the nine ratings already match the spec; unchanged.

## Cleanup
6. Deleted the unmounted `JiraStaffMapSettings.jsx` / `JiraStaffInvites.jsx`.
   Scout account links give Phase 8 each scout's Atlassian account id.
7. `modules/forge/rovo-routes.ts` is now a 410 Gone stub (it still served
   Matchday fixture data to any signed-in member). Obsolete
   `rovo-access.test.ts` removed; a stub test added.
8. `manifest.yml`: all `matchday-*` / `md-*` keys renamed to scout names;
   the ngrok URL is replaced by a placeholder. Before deploying run
   `npm run set-backend-url -- https://<host>` in `matchday-os/`
   (add `--allow-tunnel` for a dev tunnel).
   **Renaming module keys means a fresh `forge deploy`; do not rely on
   in-place upgrade of an installed copy.**

## Security fixes found while doing this
- **Assignment ownership**: a report may only reference the caller's own
  assignment (assignment managers excepted), and its player must match the
  assignment's player. Previously any scout could close another scout's
  assignment by putting its id on a report.
- **Self-linking**: `POST /scouts/me/link` was open to any scout, letting them
  claim any staff record. It now requires `recruit.scouts.manage`.

## Not changed
- Role mapping: admin/staff still stand in for Head Scout / Scout (Phase 11).
- `modules/mcp/server.ts` still lists fixture tools (dev-only; Phase 10).
- Phases 7–11 untouched.

## Apply
```
unzip football-jira-main.zip && cd football-jira-main
git apply --check scout-desk-phases-1-6-fixes.patch   # or: patch -p1 --dry-run
git apply scout-desk-phases-1-6-fixes.patch
```
Then run migrations (017 is new) and `npm run set-backend-url` before deploy.
