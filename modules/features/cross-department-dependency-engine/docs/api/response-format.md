# Response format

Single-resource endpoints return `{ "data": { ... } }`.
List endpoints return `{ "data": [...], "meta": { ... } }`.
Timestamps are ISO-8601 strings; ids are UUIDs; enum-like fields
are plain strings mirroring the DB CHECK constraints.
