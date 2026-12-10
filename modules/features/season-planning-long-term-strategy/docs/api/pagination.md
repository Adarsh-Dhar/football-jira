# Pagination

List endpoints accept `?page=<n>&limit=<n>` (defaults `page=1`,
`limit=20`, max `limit=100`) and return:

```json
{ "data": [...], "meta": { "page": 1, "limit": 20, "total": 42 } }
```
