# Event catalogue — media communications management

Domain events emitted by this module (21 types).

| Event key | Name |
|---|---|
| `accreditations.created` | `media.accreditations.created` |
| `accreditations.updated` | `media.accreditations.updated` |
| `accreditations.applied` | `media.accreditations.applied` |
| `accreditations.approved` | `media.accreditations.approved` |
| `accreditations.declined` | `media.accreditations.declined` |
| `mediaRequests.created` | `media.media_requests.created` |
| `mediaRequests.updated` | `media.media_requests.updated` |
| `mediaRequests.received` | `media.media_requests.received` |
| `mediaRequests.approved` | `media.media_requests.approved` |
| `mediaRequests.declined` | `media.media_requests.declined` |
| `pressConferences.created` | `media.press_conferences.created` |
| `pressConferences.updated` | `media.press_conferences.updated` |
| `pressConferences.scheduled` | `media.press_conferences.scheduled` |
| `pressConferences.held` | `media.press_conferences.held` |
| `pressConferences.cancelled` | `media.press_conferences.cancelled` |
| `statements.created` | `media.statements.created` |
| `statements.updated` | `media.statements.updated` |
| `statements.draft` | `media.statements.draft` |
| `statements.legal_review` | `media.statements.legal_review` |
| `statements.approved` | `media.statements.approved` |
| `statements.released` | `media.statements.released` |

Names follow `<module>.<domain>.<key>`; `created`, `updated` and
one event per status value are emitted automatically by the
generated services.
