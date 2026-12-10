# Event catalogue — communication internal collaboration

Domain events emitted by this module (32 types).

| Event key | Name |
|---|---|
| `acknowledgements.created` | `comms.acknowledgements.created` |
| `acknowledgements.updated` | `comms.acknowledgements.updated` |
| `acknowledgements.pending` | `comms.acknowledgements.pending` |
| `acknowledgements.acknowledged` | `comms.acknowledgements.acknowledged` |
| `actionItems.created` | `comms.action_items.created` |
| `actionItems.updated` | `comms.action_items.updated` |
| `actionItems.open` | `comms.action_items.open` |
| `actionItems.done` | `comms.action_items.done` |
| `actionItems.cancelled` | `comms.action_items.cancelled` |
| `announcements.created` | `comms.announcements.created` |
| `announcements.updated` | `comms.announcements.updated` |
| `announcements.draft` | `comms.announcements.draft` |
| `announcements.approved` | `comms.announcements.approved` |
| `announcements.published` | `comms.announcements.published` |
| `escalations.created` | `comms.escalations.created` |
| `escalations.updated` | `comms.escalations.updated` |
| `escalations.open` | `comms.escalations.open` |
| `escalations.acknowledged` | `comms.escalations.acknowledged` |
| `escalations.resolved` | `comms.escalations.resolved` |
| `meetings.created` | `comms.meetings.created` |
| `meetings.updated` | `comms.meetings.updated` |
| `meetings.scheduled` | `comms.meetings.scheduled` |
| `meetings.held` | `comms.meetings.held` |
| `meetings.cancelled` | `comms.meetings.cancelled` |
| `messageThreads.created` | `comms.message_threads.created` |
| `messageThreads.updated` | `comms.message_threads.updated` |
| `messageThreads.open` | `comms.message_threads.open` |
| `messageThreads.closed` | `comms.message_threads.closed` |
| `sharedDocuments.created` | `comms.shared_documents.created` |
| `sharedDocuments.updated` | `comms.shared_documents.updated` |
| `sharedDocuments.active` | `comms.shared_documents.active` |
| `sharedDocuments.archived` | `comms.shared_documents.archived` |

Names follow `<module>.<domain>.<key>`; `created`, `updated` and
one event per status value are emitted automatically by the
generated services.
