# Event catalogue — player discipline fines behaviour management

Domain events emitted by this module (42 types).

| Event key | Name |
|---|---|
| `appeals.created` | `disc.appeals.created` |
| `appeals.updated` | `disc.appeals.updated` |
| `appeals.submitted` | `disc.appeals.submitted` |
| `appeals.under_review` | `disc.appeals.under_review` |
| `appeals.upheld` | `disc.appeals.upheld` |
| `appeals.overturned` | `disc.appeals.overturned` |
| `categories.created` | `disc.categories.created` |
| `categories.updated` | `disc.categories.updated` |
| `categories.active` | `disc.categories.active` |
| `categories.retired` | `disc.categories.retired` |
| `exemptions.created` | `disc.exemptions.created` |
| `exemptions.updated` | `disc.exemptions.updated` |
| `exemptions.requested` | `disc.exemptions.requested` |
| `exemptions.approved` | `disc.exemptions.approved` |
| `exemptions.rejected` | `disc.exemptions.rejected` |
| `fineFundEntries.created` | `disc.fine_fund_entries.created` |
| `fineFundEntries.updated` | `disc.fine_fund_entries.updated` |
| `incidents.created` | `disc.incidents.created` |
| `incidents.updated` | `disc.incidents.updated` |
| `incidents.reported` | `disc.incidents.reported` |
| `incidents.under_review` | `disc.incidents.under_review` |
| `incidents.sanction_proposed` | `disc.incidents.sanction_proposed` |
| `incidents.closed` | `disc.incidents.closed` |
| `policies.created` | `disc.policies.created` |
| `policies.updated` | `disc.policies.updated` |
| `policies.draft` | `disc.policies.draft` |
| `policies.active` | `disc.policies.active` |
| `policies.retired` | `disc.policies.retired` |
| `reports.created` | `disc.reports.created` |
| `reports.updated` | `disc.reports.updated` |
| `reports.requested` | `disc.reports.requested` |
| `reports.generated` | `disc.reports.generated` |
| `sanctionNotifications.created` | `disc.sanction_notifications.created` |
| `sanctionNotifications.updated` | `disc.sanction_notifications.updated` |
| `sanctions.created` | `disc.sanctions.created` |
| `sanctions.updated` | `disc.sanctions.updated` |
| `sanctions.proposed` | `disc.sanctions.proposed` |
| `sanctions.approved` | `disc.sanctions.approved` |
| `sanctions.notified` | `disc.sanctions.notified` |
| `sanctions.paid` | `disc.sanctions.paid` |
| `sanctions.disputed` | `disc.sanctions.disputed` |
| `sanctions.waived` | `disc.sanctions.waived` |

Names follow `<module>.<domain>.<key>`; `created`, `updated` and
one event per status value are emitted automatically by the
generated services.
