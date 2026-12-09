# Permissions Matrix

Roles are assigned by the host platform; the module checks
permissions via `policies/permissions.ts`. The matrix below is
the intended policy — keep it in sync with that file.

| Capability | Player/Guardian | Coach | Academy Staff | Club Admin | Safeguarding Officer |
| ---------- | --------------- | ----- | ------------- | ---------- | -------------------- |
| Own player profile | read (self/ward) | — | read/write | read/write | read |
| Other players | — | team-scoped | read/write | read/write | read |
| Guardians | own record | read | read/write | read/write | read |
| Consents | grant/withdraw (own wards) | read | read | read/write | read |
| Teams/rosters | read | manage assigned | manage | manage | read |
| Training sessions | read (ward's team) | manage | manage | manage | read |
| Attendance | read own ward | record/correct | record/correct | manage | read |
| Development plans | read own ward | create/review | read | manage | read |
| Assessments | read own ward | create/score | read | manage | read |
| Trials | apply | assess | manage | manage | read |
| Registrations | view own ward | — | manage | approve | read |
| Contracts | view/sign (guardian) | — | initiate | approve | read |
| Pathways | view own ward | recommend | manage | approve | read |
| Safeguarding cases | — | — | — | limited | full |
| Documents | own uploads | team docs | manage | manage | restricted |
| Events | RSVP (self/ward) | manage | manage | manage | read |
| Reports | own ward summary | team reports | academy reports | all | audit reports |

`—` = no access. All access is additionally scoped by `club_id`.
