export const AcademyPermission = {
  PlayersRead: "academy.players.read",
  PlayersCreate: "academy.players.create",
  PlayersUpdate: "academy.players.update",
  GuardiansRead: "academy.guardians.read",
  GuardiansManage: "academy.guardians.manage",
  ConsentsRead: "academy.consents.read",
  ConsentsManage: "academy.consents.manage",
  TeamsRead: "academy.teams.read",
  TeamsManage: "academy.teams.manage",
  CoachesRead: "academy.coaches.read",
  CoachesManage: "academy.coaches.manage",
  TrainingRead: "academy.training.read",
  TrainingManage: "academy.training.manage",
  AttendanceRead: "academy.attendance.read",
  AttendanceManage: "academy.attendance.manage",
  DevelopmentRead: "academy.development.read",
  DevelopmentManage: "academy.development.manage",
  AssessmentsRead: "academy.assessments.read",
  AssessmentsWrite: "academy.assessments.write",
  TrialsRead: "academy.trials.read",
  TrialsManage: "academy.trials.manage",
  RegistrationsRead: "academy.registrations.read",
  RegistrationsManage: "academy.registrations.manage",
  RegistrationsApprove: "academy.registrations.approve",
  ContractsRead: "academy.contracts.read",
  ContractsManage: "academy.contracts.manage",
  PathwaysRead: "academy.pathways.read",
  PathwaysManage: "academy.pathways.manage",
  SafeguardingRead: "academy.safeguarding.read",
  SafeguardingManage: "academy.safeguarding.manage",
  DocumentsRead: "academy.documents.read",
  DocumentsManage: "academy.documents.manage",
  EventsRead: "academy.events.read",
  EventsManage: "academy.events.manage",
  ReportsRead: "academy.reports.read",
} as const;

export type AcademyPermission =
  (typeof AcademyPermission)[keyof typeof AcademyPermission];

export const ACADEMY_PERMISSIONS: readonly string[] =
  Object.values(AcademyPermission);
