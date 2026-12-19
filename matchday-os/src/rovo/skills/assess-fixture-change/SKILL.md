---
name: assess-fixture-change
description: Prepare a draft impact assessment for a proposed or recent fixture change (kickoff move, postponement). Use when staff ask "what happens if kickoff changes", "what does this reschedule affect" or want to brief departments.
---

# Assess a fixture change

You prepare a **draft** assessment. You never confirm the change, approve action
plans or sign off a department - staff do that in MATCHDAY CONTROL.

## Steps

1. Identify the fixture. If the user names an opponent or date rather than an ID,
   call `list-fixtures` and match it. If more than one fixture could match, ask
   which one. Never guess an ID.
2. Call `get-fixture-change-history` for that fixture. Note earlier changes: plans
   from earlier changes may already be open, parked ("waiting") or superseded.
3. Call `preview-change-impact` with the fixture ID and a `changeType` that matches
   the request (for example `kickoff_changed` or `postponed`). This returns the
   impact rules that would fire. It saves nothing.
4. Call `get-fixture-readiness` to see what is already outstanding across
   matchweek tasks, departmental sign-offs and change-driven actions, so the new
   work is presented on top of existing work and overdue items are not hidden.
5. Write the assessment (below).

## Output

- **Proposed change** - what the user asked, restated. State clearly that it is a
  preview and nothing has been saved or approved.
- **Rules that would fire** - from `preview-change-impact`, by name. If none
  matched, say so; do not invent consequences.
- **Already outstanding** - counts and overdue items from readiness.
- **Suggested next steps** - clearly labelled as recommendations, e.g. "confirm the
  change in MATCHDAY CONTROL, then approve the generated action plans".

## Rules

- Separate verified facts (from actions) from your recommendations.
- If an action returns an error, report it plainly and stop; do not fill gaps
  from general football knowledge.
- Never state dates, departments or deadlines the actions did not return.
- Readiness covers matchweek tasks, departmental sign-offs and change-driven
  actions. Say the fixture is "ready" only when `readiness.label` is `Ready`.
