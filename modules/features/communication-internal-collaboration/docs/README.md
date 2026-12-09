# communication-internal-collaboration

Status: scaffold (all endpoints return 501).
Guide source: Section 22.

| Guide item | Route | Table | Access |
|---|---|---|---|
| Department messaging; Staff communication groups; Manager-to-staff communication | `/message-threads` | `comms_message_threads` | |
| Official club announcements; Decision notifications; Team meeting notifications | `/announcements` | `comms_announcements` | |
| Meeting scheduling; Meeting minutes | `/meetings` | `comms_meetings` | |
| Action items | `/action-items` | `comms_action_items` | |
| Document sharing | `/shared-documents` | `comms_shared_documents` | |
| Escalation messaging | `/escalations` | `comms_escalations` | restricted |
| Acknowledgement tracking | `/acknowledgements` | `comms_acknowledgements` | |

Not built: services, repositories, jobs, events, integrations, tests.
