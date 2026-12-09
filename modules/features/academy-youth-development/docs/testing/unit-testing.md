# Unit Testing

## Targets

- `utils/**` — date/age, pagination, file-type, redaction,
  retry/timeout helpers.
- `errors/**` — factories produce correct status/code/details.
- `config/env.ts` — `parseEnv()` schema validation.
- `policies/permissions.ts` — permission resolution.
- `events/` — envelope construction, registry dispatch.
- `jobs/job.types.ts` — `defineAcademyJob()` validation.

## Conventions

- Pure functions preferred; inject clock/id/random where needed
  (`utils/date/*` accept explicit dates).
- Assert error codes, not just messages.
- No I/O in unit tests — providers and DB are faked at the port
  boundary.
