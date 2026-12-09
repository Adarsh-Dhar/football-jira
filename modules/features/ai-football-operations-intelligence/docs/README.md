# ai-football-operations-intelligence

Status: scaffold (all endpoints return 501).
Guide source: Section 25.

AI suggests and coordinates only. It must not impose fines, give medical clearance, make disciplinary judgments or make confidential employment decisions. Enforce this in the service layer.

| Guide item | Route | Table | Access |
|---|---|---|---|
| AI Manager; the department agents (Matchweek to Recruitment) | `/agents` | `aiops_agents` | |
| Answers questions about the club | `/queries` | `aiops_queries` | restricted |
| Suggest and coordinate actions | `/suggestions` | `aiops_suggestions` | restricted |
| Executive Briefing Agent | `/briefings` | `aiops_briefings` | restricted |

Not built: services, repositories, jobs, events, integrations, tests.
