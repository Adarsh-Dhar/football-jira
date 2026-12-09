# Pagination

List endpoints accept:

| Parameter | Type | Default | Max |
| --------- | ---- | ------- | --- |
| `limit` | integer | 20 | 100 |
| `cursor` | opaque string | — | — |

Bounds come from `config/app.config.ts` → `pagination`.

## Response

```json
{
  "success": true,
  "data": [ ... ],
  "pagination": {
    "limit": 20,
    "cursor": "opaque-next-cursor",
    "hasMore": true
  }
}
```

`cursor` is opaque — clients must not parse it. Sort order is
stable (typically `created_at`/`id`); filter parameters are
defined per route in `schemas/*.schemas.ts`.

`utils/data/pagination.utils.ts` provides shared helpers once
repositories land.
