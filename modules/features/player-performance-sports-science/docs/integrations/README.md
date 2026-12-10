# Integrations

GPS, wearable and match-performance data originate in
dedicated sports-science systems. This module exposes ports
only (`integrations/performance/ports.ts`):

- `SportsScienceDataPort.getSessionLoadSummaries()` -
  authorised per-session load summaries.
- `SportsScienceDataPort.getMatchSummaries()` -
  authorised per-match summary references.

`createSportsScienceProvider()` currently returns
`UnconfiguredSportsScienceProvider`, which reports itself
unconfigured via `healthCheck()` until a vendor contract is
selected. No calculation engines live here.
