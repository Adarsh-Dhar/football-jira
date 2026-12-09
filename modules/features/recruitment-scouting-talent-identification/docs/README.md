# recruitment-scouting-talent-identification

Status: scaffold (all endpoints return 501).
Guide source: Section 11.

| Guide item | Route | Table | Access |
|---|---|---|---|
| Scouting assignments; Match observation assignments | `/scouting-assignments` | `recruit_scouting_assignments` | |
| Player discovery; Transfer target tracking; Recruitment pipeline | `/targets` | `recruit_targets` | restricted |
| Scouting reports; Player evaluation; Technical assessment; Tactical assessment | `/scouting-reports` | `recruit_scouting_reports` | restricted |
| Recruitment shortlists; Position-specific requirements | `/shortlists` | `recruit_shortlists` | |
| Recruitment meetings | `/meetings` | `recruit_meetings` | |
| Recruitment approval workflows | `/approvals` | `recruit_approvals` | restricted |
| Trial management | `/trials` | `recruit_trials` | |
| Background due diligence | `/due-diligence` | `recruit_due_diligence` | restricted |
| Medical assessment coordination | `/medical-requests` | `recruit_medical_requests` | restricted |
| Recruitment reporting | `/reports` | `recruit_reports` | |

Not built: services, repositories, jobs, events, integrations, tests.
