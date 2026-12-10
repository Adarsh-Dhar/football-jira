# Event catalogue — travel accommodation relocation

Domain events emitted by this module (35 types).

| Event key | Name |
|---|---|
| `accommodations.created` | `accom.accommodations.created` |
| `accommodations.updated` | `accom.accommodations.updated` |
| `accommodations.active` | `accom.accommodations.active` |
| `accommodations.inactive` | `accom.accommodations.inactive` |
| `familyTravel.created` | `accom.family_travel.created` |
| `familyTravel.updated` | `accom.family_travel.updated` |
| `familyTravel.requested` | `accom.family_travel.requested` |
| `familyTravel.confirmed` | `accom.family_travel.confirmed` |
| `familyTravel.cancelled` | `accom.family_travel.cancelled` |
| `housingSupport.created` | `accom.housing_support.created` |
| `housingSupport.updated` | `accom.housing_support.updated` |
| `housingSupport.open` | `accom.housing_support.open` |
| `housingSupport.done` | `accom.housing_support.done` |
| `relocationCases.created` | `accom.relocation_cases.created` |
| `relocationCases.updated` | `accom.relocation_cases.updated` |
| `relocationCases.planned` | `accom.relocation_cases.planned` |
| `relocationCases.in_progress` | `accom.relocation_cases.in_progress` |
| `relocationCases.completed` | `accom.relocation_cases.completed` |
| `relocationTasks.created` | `accom.relocation_tasks.created` |
| `relocationTasks.updated` | `accom.relocation_tasks.updated` |
| `relocationTasks.open` | `accom.relocation_tasks.open` |
| `relocationTasks.done` | `accom.relocation_tasks.done` |
| `reservations.created` | `accom.reservations.created` |
| `reservations.updated` | `accom.reservations.updated` |
| `reservations.requested` | `accom.reservations.requested` |
| `reservations.confirmed` | `accom.reservations.confirmed` |
| `reservations.cancelled` | `accom.reservations.cancelled` |
| `roomAllocations.created` | `accom.room_allocations.created` |
| `roomAllocations.updated` | `accom.room_allocations.updated` |
| `visaApplications.created` | `accom.visa_applications.created` |
| `visaApplications.updated` | `accom.visa_applications.updated` |
| `visaApplications.draft` | `accom.visa_applications.draft` |
| `visaApplications.submitted` | `accom.visa_applications.submitted` |
| `visaApplications.approved` | `accom.visa_applications.approved` |
| `visaApplications.rejected` | `accom.visa_applications.rejected` |

Names follow `<module>.<domain>.<key>`; `created`, `updated` and
one event per status value are emitted automatically by the
generated services.
