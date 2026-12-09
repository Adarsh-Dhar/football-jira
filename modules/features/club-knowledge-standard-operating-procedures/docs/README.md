# club-knowledge-standard-operating-procedures

Status: scaffold (all endpoints return 501).
Guide source: Section 24 - Club Knowledge & SOPs.
Permission prefix: `sop.` (restricted resources use `sop.restricted.`).

| Guide item | Route | Table | Access |
|---|---|---|---|
| Club/Coaching/Player/Staff handbooks; Department manuals | `/documents` | `sop_documents` |  + approval |
| Document version history | `/document-versions` | `sop_document_versions` |  |
| Matchday, emergency, travel and kit procedures | `/procedures` | `sop_procedures` |  + approval |
| Approved operating checklists | `/checklists` | `sop_checklists` |  |
| Training templates | `/templates` | `sop_templates` |  |
| Policy acknowledgement | `/acknowledgements` | `sop_acknowledgements` |  |

Also generated: `sop_audit_logs`, `sop_event_outbox`.

Not built: services, repositories, jobs, events, integrations, tests.
