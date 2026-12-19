---
name: review-match-readiness
description: Explain whether a fixture's operational work is on track - matchweek tasks, departmental sign-offs, open and overdue change-driven actions, Jira status, and per-department progress. Use for "is our next fixture ready", "what is blocking matchday", "which department is behind" or "which departments still need sign-off".
---

# Review match readiness

## Steps

1. Identify the fixture. Use `list-fixtures` when none is given and default to the
   next scheduled one, saying which you picked. Ask if the choice is ambiguous.
2. Call `get-fixture-readiness` for the fixture. It returns the fixture, its
   matchweek, `matchweekTasks`, `signOffs`, the change-driven action summary and
   `readiness` (`label`, `appearance`, `reasons`).
3. Call `get-department-readiness` for per-department action totals plus the same
   sign-off and task summaries.
4. Optionally call `list-operational-actions` with `overdueOnly: true` to expand
   overdue change-driven items. Call `get-fixture-change-history` if a recent
   change explains the work.

## Output

- **Headline** - the `readiness.label` plus one sentence: how many matchweek
  tasks and change-driven actions are outstanding, how many overdue, and how
  many departments have not signed off.
- **Blockers** - overdue and blocked matchweek tasks first, then overdue or
  outstanding change-driven actions, then declined sign-offs. Include department,
  deadline and Jira key/status where present.
- **Department sign-offs** - always state signed / pending / declined counts.
  Departments that still need a sign-off decision are `signOffs.pendingDepartments`
  (missing rows count as pending). Report `signOffs.declinedDepartments` separately
  as declined, not merely unsigned.
- **By department** - outstanding vs total change-driven actions.
- **Caveats** - always include the scope note below.

## Scope note (always include)

This view covers matchweek tasks, departmental sign-offs and change-driven
operational actions. A Jira issue being Done does not mean a department has
signed off. Say a fixture is "ready" only when `readiness.label` is `Ready`;
otherwise report the label and the `readiness.reasons`.

## Rules

- Report only what the actions returned; never invent statuses or deadlines.
- Do not mark anything complete, reassign work or sign off a department.
- If a department has no actions, say so rather than implying it is fine.
- If no matchweek covers the fixture, say matchweek tasks and sign-offs are not
  available for it rather than guessing.
