---
name: review-match-readiness
description: Explain whether a fixture's operational work is on track - open and overdue actions, Jira status, and per-department progress. Use for "is our next fixture ready", "what is blocking matchday" or "which department is behind".
---

# Review match readiness

## Steps

1. Identify the fixture. Use `list-fixtures` when none is given and default to the
   next scheduled one, saying which you picked. Ask if the choice is ambiguous.
2. Call `get-fixture-readiness` for the outstanding and overdue actions and the
   blockers list (overdue first).
3. Call `get-department-readiness` for per-department totals.
4. Optionally call `list-operational-actions` with `overdueOnly: true` to expand
   overdue items. Call `get-fixture-change-history` if a recent change explains the
   work.

## Output

- **Headline** - one sentence: how many actions are outstanding, how many overdue.
- **Blockers** - overdue first, each with department, deadline and Jira key/status
  where present.
- **By department** - outstanding vs total.
- **Caveats** - always include the scope note below.

## Scope note (always include)

This view covers change-driven operational actions only. Department **sign-offs are
not included**, and a Jira issue being Done does not mean a department has signed
off. So when `actionsCleared` is true say "all change-driven actions are
complete", never "the fixture is ready" - readiness also needs the departments to
sign off in MATCHDAY CONTROL.

## Rules

- Report only what the actions returned; never invent statuses or deadlines.
- Do not mark anything complete, reassign work or sign off a department.
- If a department has no actions, say so rather than implying it is fine.
