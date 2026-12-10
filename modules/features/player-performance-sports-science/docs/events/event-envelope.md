# Event envelope — player performance sports science

Events carry `perf.<domain>.<key>` names and a metadata block
(correlation id, club id, actor id, timestamp) produced by
`utils/event-meta.utils.ts`. Payloads contain the domain row's
camelCase fields plus `previous` values for updates.
