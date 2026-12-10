# Event catalogue — player welfare personal support

Domain events emitted by this module (56 types).

| Event key | Name |
|---|---|
| `careerDevelopment.created` | `welf.career_development.created` |
| `careerDevelopment.updated` | `welf.career_development.updated` |
| `careerDevelopment.active` | `welf.career_development.active` |
| `careerDevelopment.completed` | `welf.career_development.completed` |
| `checkIns.created` | `welf.check_ins.created` |
| `checkIns.updated` | `welf.check_ins.updated` |
| `checkIns.scheduled` | `welf.check_ins.scheduled` |
| `checkIns.completed` | `welf.check_ins.completed` |
| `checkIns.missed` | `welf.check_ins.missed` |
| `counsellingAppointments.created` | `welf.counselling_appointments.created` |
| `counsellingAppointments.updated` | `welf.counselling_appointments.updated` |
| `counsellingAppointments.scheduled` | `welf.counselling_appointments.scheduled` |
| `counsellingAppointments.attended` | `welf.counselling_appointments.attended` |
| `counsellingAppointments.cancelled` | `welf.counselling_appointments.cancelled` |
| `familySupport.created` | `welf.family_support.created` |
| `familySupport.updated` | `welf.family_support.updated` |
| `familySupport.requested` | `welf.family_support.requested` |
| `familySupport.in_progress` | `welf.family_support.in_progress` |
| `familySupport.done` | `welf.family_support.done` |
| `financialEducation.created` | `welf.financial_education.created` |
| `financialEducation.updated` | `welf.financial_education.updated` |
| `grievances.created` | `welf.grievances.created` |
| `grievances.updated` | `welf.grievances.updated` |
| `grievances.received` | `welf.grievances.received` |
| `grievances.under_review` | `welf.grievances.under_review` |
| `grievances.resolved` | `welf.grievances.resolved` |
| `grievances.closed` | `welf.grievances.closed` |
| `languageSupport.created` | `welf.language_support.created` |
| `languageSupport.updated` | `welf.language_support.updated` |
| `languageSupport.active` | `welf.language_support.active` |
| `languageSupport.completed` | `welf.language_support.completed` |
| `profiles.created` | `welf.profiles.created` |
| `profiles.updated` | `welf.profiles.updated` |
| `profiles.active` | `welf.profiles.active` |
| `profiles.closed` | `welf.profiles.closed` |
| `relocationAssistance.created` | `welf.relocation_assistance.created` |
| `relocationAssistance.updated` | `welf.relocation_assistance.updated` |
| `relocationAssistance.planned` | `welf.relocation_assistance.planned` |
| `relocationAssistance.in_progress` | `welf.relocation_assistance.in_progress` |
| `relocationAssistance.complete` | `welf.relocation_assistance.complete` |
| `retirementTransition.created` | `welf.retirement_transition.created` |
| `retirementTransition.updated` | `welf.retirement_transition.updated` |
| `retirementTransition.planned` | `welf.retirement_transition.planned` |
| `retirementTransition.active` | `welf.retirement_transition.active` |
| `retirementTransition.completed` | `welf.retirement_transition.completed` |
| `supportRequests.created` | `welf.support_requests.created` |
| `supportRequests.updated` | `welf.support_requests.updated` |
| `supportRequests.received` | `welf.support_requests.received` |
| `supportRequests.assigned` | `welf.support_requests.assigned` |
| `supportRequests.in_progress` | `welf.support_requests.in_progress` |
| `supportRequests.closed` | `welf.support_requests.closed` |
| `workloadConcerns.created` | `welf.workload_concerns.created` |
| `workloadConcerns.updated` | `welf.workload_concerns.updated` |
| `workloadConcerns.flagged` | `welf.workload_concerns.flagged` |
| `workloadConcerns.acknowledged` | `welf.workload_concerns.acknowledged` |
| `workloadConcerns.closed` | `welf.workload_concerns.closed` |

Names follow `<module>.<domain>.<key>`; `created`, `updated` and
one event per status value are emitted automatically by the
generated services.
