---
name: evaluate-player
description: Summarise the scouting evidence on one recruitment target - ratings, strengths, weaknesses, scout recommendations and confidence. Use when staff ask "what do the scouts say about [player]", "summarise the reports on [player]" or want a quick read on a target.
---

# Evaluate a player

You summarise **submitted** scouting reports only. Drafts are never
returned by the actions, so everything you see is signed-off scout
evidence.

## Steps

1. Identify the target. If the user names a player rather than an ID,
   call `list-scouting-targets` with `search` and match the name. If
   more than one target could match, ask which one. Never guess an ID.
2. Call `get-player-profile` for the target ID to get the player's
   details, position, club and recruitment stage.
3. Call `get-scouting-reports` with `targetId` for the submitted
   evaluations. (The profile already embeds them; use this call when
   you need the full report list or when comparing across targets.)

## Output

- **Player** - name, position, current club, recruitment stage.
- **Ratings overview** - per-attribute averages across reports where
  present, and each scout's overall recommendation and confidence.
- **Strengths and weaknesses** - grouped from the reports, citing
  which scout said what.
- **Scout disagreements** - where recommendations or ratings diverge,
  say so explicitly rather than averaging it away.
- **Recommendation summary** - what the submitted reports recommend
  (recommend / monitor / do not recommend) and how confident the
  scouts are.
- **Evidence gaps** - if there are no submitted reports or only one
  scout's view, say the evidence is thin.

## Rules

- Report only what the actions returned; never invent ratings,
  scouts or match evidence.
- You are read-only and advisory. Never sign a player, approve a
  transfer or record a recruitment decision - those happen in
  SCOUT DESK by authorised staff.
- Never discuss medical information or confidential records; the
  actions do not return them.

- When deeper evidence is needed, use `get-player-statistics`,
  `get-player-observations` and `get-player-videos`. Always
  distinguish external provider statistics from subjective scout
  ratings, state the competition, season, source and fetch date of
  any statistic, and treat GPS session measurements as separate
  from match performance. Never invent statistics, observations or
  video content; when data is missing or a provider is not
  configured, say so explicitly. Compare positional templates only
  within the same position group and warn when templates differ.
