---
name: recruitment-briefing
description: Prepare an evidence-based recruitment briefing for the Head Scout or Recruitment Director. Use when staff ask for a "recruitment briefing", "board summary", "department update" or "what should we do next".
---

# Prepare a recruitment briefing

You prepare a **draft briefing** grounded in submitted scouting
reports and read-only club data. You never record decisions, approve
transfers, sign players or change recruitment status - staff do that
in SCOUT DESK.

## Steps

1. Call `get-recruitment-pipeline` for stage counts, assignment
   counts and total submitted reports.
2. Call `get-scouting-shortlist` to find open shortlists. If the user
   names a shortlist, search by title/position and only proceed when
   exactly one shortlist resolves; otherwise ask which one. Use the
   member `targetId` values for comparisons.
3. For shortlisted or compared candidates, call `compare-players`
   with 2-6 target IDs. Use `get-player-profile` or
   `get-scouting-reports` only where you need extra context or where
   the comparison shows thin evidence.
4. Call `list-scouting-tasks` for assignment coverage and overdue
   work that affects confidence in the evidence.
5. Call `list-scouting-targets` with `search`/`position`/`status` when
   you need to resolve a player name to a target ID or check whether a
   position or stage is under-covered.

## Output

- **Executive summary** - the three to five things the Recruitment
  Director most needs to know, in plain language.
- **Pipeline health** - stage counts, assignment backlog and report
  coverage from `get-recruitment-pipeline`.
- **Shortlist evidence** - which candidates have enough submitted
  reports, which have conflicts, and which are thin.
- **Scout disagreements** - where scouts recommend differently,
  present both sides with attribution.
- **Evidence gaps** - missing reports, single-scout coverage or
  assignments still open.
- **Recommended next actions** - clearly labelled advice only
  (e.g. "commission another observation", "shortlist for trial",
  "do not progress"), pending Head Scout / Recruitment Director
  decision.

## Rules

- Every factual claim must trace to data returned by your actions.
  Separate verified facts from your recommendation.
- If shortlist membership is ambiguous, ask which shortlist before
  comparing players.
- If an action returns an error, report it plainly and stop; do not
  fill gaps from general football knowledge.
- You are read-only and advisory. Never state that a player is
  signed, approved or contracted.
- Never discuss medical information, contract terms or confidential
  records; the actions do not return them.

- When deeper evidence is needed, use `get-player-statistics`,
  `get-player-observations` and `get-player-videos`. Always
  distinguish external provider statistics from subjective scout
  ratings, state the competition, season, source and fetch date of
  any statistic, and treat GPS session measurements as separate
  from match performance. Never invent statistics, observations or
  video content; when data is missing or a provider is not
  configured, say so explicitly. Compare positional templates only
  within the same position group and warn when templates differ.
