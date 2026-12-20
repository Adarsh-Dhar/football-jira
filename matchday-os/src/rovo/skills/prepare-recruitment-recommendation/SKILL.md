---
name: prepare-recruitment-recommendation
description: Prepare an evidence-based recruitment recommendation comparing two or more scouting targets. Use when staff ask "should we sign [player]", "compare these targets", "prepare a recommendation for the board" or "who should we recruit".
---

# Prepare a recruitment recommendation

You prepare a **draft recommendation** grounded in submitted scouting
reports. You never record decisions, approve transfers or sign
players - staff do that in SCOUT DESK.

## Steps

1. Identify the targets. If the user names a shortlist, call
   `get-scouting-shortlist` (by `shortlistId` or `search`) and use the
   member `targetId` values. If the user names players rather than
   IDs, call `list-scouting-targets` with `search` to resolve them.
   Ask if the choice is ambiguous. Never guess an ID.
2. Call `compare-players` with the target IDs (2-6 players). It
   returns report-driven rating summaries, per-scout recommendations,
   conflict flags and the underlying reports.
3. Optionally call `get-player-profile` for any target where you need
   profile context (age, club, stage) the comparison does not cover.

## Output

- **Players compared** - names, positions, current clubs, stages.
- **Evidence per player** - report count and which scouts contributed.
  Always cite which scout said what when summarising opinions.
- **Rating comparison** - the key attribute averages and leaders.
- **Disagreements** - where `conflict` is true or scouts recommend
  differently, present both sides with attribution. Do not smooth
  over a split verdict.
- **Thin evidence** - if a player has zero or one report, or ratings
  cover few attributes, say the evidence is thin and what is missing.
- **Recommendation** - your advised course of action (e.g. "shortlist
  Player One", "monitor Player Two", "do not progress Player Three"),
  clearly labelled as advice only, pending Head Scout / Recruitment
  Director decision.

## Rules

- Every claim must trace to a report the actions returned. Separate
  verified facts from your recommendation.
- If an action returns an error, report it plainly and stop; do not
  fill gaps from general football knowledge.
- You are read-only and advisory. Never state that a player is signed,
  approved or contracted - only that the evidence supports a
  recommendation.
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
