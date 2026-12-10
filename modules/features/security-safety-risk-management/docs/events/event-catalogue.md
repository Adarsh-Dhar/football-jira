# Event catalogue — security safety risk management

Domain events emitted by this module (34 types).

| Event key | Name |
|---|---|
| `accessPasses.created` | `sec.access_passes.created` |
| `accessPasses.updated` | `sec.access_passes.updated` |
| `accessPasses.requested` | `sec.access_passes.requested` |
| `accessPasses.approved` | `sec.access_passes.approved` |
| `accessPasses.revoked` | `sec.access_passes.revoked` |
| `incidents.created` | `sec.incidents.created` |
| `incidents.updated` | `sec.incidents.updated` |
| `incidents.reported` | `sec.incidents.reported` |
| `incidents.investigating` | `sec.incidents.investigating` |
| `incidents.closed` | `sec.incidents.closed` |
| `inspections.created` | `sec.inspections.created` |
| `inspections.updated` | `sec.inspections.updated` |
| `inspections.scheduled` | `sec.inspections.scheduled` |
| `inspections.passed` | `sec.inspections.passed` |
| `inspections.failed` | `sec.inspections.failed` |
| `procedures.created` | `sec.procedures.created` |
| `procedures.updated` | `sec.procedures.updated` |
| `procedures.draft` | `sec.procedures.draft` |
| `procedures.approved` | `sec.procedures.approved` |
| `procedures.retired` | `sec.procedures.retired` |
| `risks.created` | `sec.risks.created` |
| `risks.updated` | `sec.risks.updated` |
| `risks.open` | `sec.risks.open` |
| `risks.mitigated` | `sec.risks.mitigated` |
| `risks.closed` | `sec.risks.closed` |
| `securityPlans.created` | `sec.security_plans.created` |
| `securityPlans.updated` | `sec.security_plans.updated` |
| `securityPlans.draft` | `sec.security_plans.draft` |
| `securityPlans.approved` | `sec.security_plans.approved` |
| `visitors.created` | `sec.visitors.created` |
| `visitors.updated` | `sec.visitors.updated` |
| `visitors.expected` | `sec.visitors.expected` |
| `visitors.checked_in` | `sec.visitors.checked_in` |
| `visitors.checked_out` | `sec.visitors.checked_out` |

Names follow `<module>.<domain>.<key>`; `created`, `updated` and
one event per status value are emitted automatically by the
generated services.
