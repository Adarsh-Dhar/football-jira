# Event envelope — recruitment scouting talent identification

Events carry `recruit.<domain>.<key>` names and a metadata block
(correlation id, club id, actor id, timestamp) produced by
`utils/event-meta.utils.ts`. Payloads contain the domain row's
camelCase fields plus `previous` values for updates.
