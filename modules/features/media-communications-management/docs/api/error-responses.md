# Error responses

Errors are normalised to a consistent shape by the module error
handler:

```json
{ "error": { "code": "KIT_ORDERS_NOT_FOUND", "message": "...", "status": 404 } }
```

`code` is `<PREFIX>_<DOMAIN>_<KIND>` where kind is one of
`NOT_FOUND` (404), `INVALID_INPUT` (400/422), `CONFLICT` (409),
`INVALID_TRANSITION` (422) or `FORBIDDEN` (403). Validation
failures return 400 with per-field details.
