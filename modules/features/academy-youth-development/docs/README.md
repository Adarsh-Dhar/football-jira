# Academy Youth Development — Documentation

Technical documentation for the `academy-youth-development` module.

## Contents

| Area | Description |
| ---- | ----------- |
| [architecture.md](architecture.md) | Module layout, request flow and layer responsibilities |
| [module-overview.md](module-overview.md) | Domain summary and feature inventory |
| [api/](api/) | OpenAPI contract, auth, response format, pagination, errors, webhooks |
| [database/](database/) | Schema, relationships, migrations, data dictionary |
| [security/](security/) | Authentication, authorization, permissions, data protection, safeguarding, audit |
| [workflows/](workflows/) | End-to-end Academy business processes |
| [integrations/](integrations/) | External provider setup and contracts |
| [jobs/](jobs/) | Job catalogue, scheduling, retries, failure handling |
| [events/](events/) | Event catalogue, envelope, handlers, outbox |
| [operations/](operations/) | Environment setup, deployment, monitoring, backup, troubleshooting |
| [testing/](testing/) | Testing strategy and conventions |
| [decisions/](decisions/) | Architecture decision records |

## Conventions

- All docs describe the module as implemented; planned-but-unbuilt
  behaviour is marked **Planned**.
- API paths are relative to `/modules/academy-youth-development`.
- Error codes are defined in `errors/error-codes.ts` and are stable
  API contract.
