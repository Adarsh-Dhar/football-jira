# Job Failure Handling

## Error mapping

| Failure | Error code | HTTP (if surfaced) |
| ------- | ---------- | ------------------ |
| Unknown job/task | `ACADEMY_JOB_NOT_REGISTERED` | 500 |
| Bad payload | `ACADEMY_JOB_INVALID_PAYLOAD` | 400 |
| Handler threw | `ACADEMY_JOB_EXECUTION_FAILED` | 500 |
| Retries exhausted | `ACADEMY_JOB_RETRY_LIMIT_EXCEEDED` | 500 |

Defined in `errors/job.errors.ts`.

## Practices

- Handlers must not throw raw provider errors — wrap in
  `IntegrationError` or `HttpError`.
- Partial progress: prefer per-item transactions
  (`database/withTransaction`) so one bad record doesn't roll
  back the whole run; record per-item failures in logs/metrics.
- Notifications/jobs touching children must respect safeguarding
  and consent rules.
- `maintenance.failed-job-cleanup` purges terminal failures per
  retention policy.
