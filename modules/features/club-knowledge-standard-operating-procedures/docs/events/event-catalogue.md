# Event catalogue — club knowledge standard operating procedures

Domain events emitted by this module (25 types).

| Event key | Name |
|---|---|
| `acknowledgements.created` | `sop.acknowledgements.created` |
| `acknowledgements.updated` | `sop.acknowledgements.updated` |
| `checklists.created` | `sop.checklists.created` |
| `checklists.updated` | `sop.checklists.updated` |
| `checklists.draft` | `sop.checklists.draft` |
| `checklists.active` | `sop.checklists.active` |
| `checklists.retired` | `sop.checklists.retired` |
| `documentVersions.created` | `sop.document_versions.created` |
| `documentVersions.updated` | `sop.document_versions.updated` |
| `documents.created` | `sop.documents.created` |
| `documents.updated` | `sop.documents.updated` |
| `documents.draft` | `sop.documents.draft` |
| `documents.in_review` | `sop.documents.in_review` |
| `documents.published` | `sop.documents.published` |
| `documents.retired` | `sop.documents.retired` |
| `procedures.created` | `sop.procedures.created` |
| `procedures.updated` | `sop.procedures.updated` |
| `procedures.draft` | `sop.procedures.draft` |
| `procedures.active` | `sop.procedures.active` |
| `procedures.retired` | `sop.procedures.retired` |
| `templates.created` | `sop.templates.created` |
| `templates.updated` | `sop.templates.updated` |
| `templates.draft` | `sop.templates.draft` |
| `templates.active` | `sop.templates.active` |
| `templates.retired` | `sop.templates.retired` |

Names follow `<module>.<domain>.<key>`; `created`, `updated` and
one event per status value are emitted automatically by the
generated services.
